import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import { useAddProduct, useUpdateProduct, useDeleteProduct, useMyProducts } from '@/hooks/useProducts';
import { supabase } from '@/integrations/supabase/client';
import { uploadUserImage } from '@/lib/storage-upload';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { compressImage } from '@/lib/image-utils';
import { toast } from 'sonner';
import { ArrowLeft, Camera, Trash2, Save, Sparkles } from 'lucide-react';
import { BackendStatusBanner } from '@/components/BackendStatusBanner';
import { OfflineQueueBanner } from '@/components/OfflineQueueBanner';
import { isBackendAvailable, looksLikeBackendDown } from '@/lib/backend-status';
import { enqueueProduct } from '@/lib/offline-queue';
import { addLocalProduct } from '@/lib/local-account';
import { useLocalAccount } from '@/hooks/useLocalAccount';
import { logError } from '@/lib/error-log';
import { useMyPlan } from '@/hooks/usePlan';
import { PLANS, minPlanFor } from '@/lib/plans';

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { user } = useAuth();
  const localAccount = useLocalAccount();
  const isLocalOnly = !user && !!localAccount;
  const { data: products } = useMyProducts();
  const addProduct = useAddProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const { productLimit, plan } = useMyPlan();
  const productCount = products?.length ?? 0;
  const limitReached = !isEdit && productLimit !== null && productCount >= productLimit;

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const initializedProduct = useRef<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEdit && products && initializedProduct.current !== id) {
      const p = products.find((p) => p.id === id);
      if (p) {
        initializedProduct.current = p.id;
        setName(p.name);
        setPrice(String(p.price));
        setStock(String(p.stock ?? 0));
        setDescription(p.description ?? '');
        setImageUrl(p.image_url ?? '');
      }
    }
  }, [isEdit, id, products]);

  const uploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await compressImage(file);
      // Mode hors ligne : data URL locale
      if (isLocalOnly || !isBackendAvailable() || !user) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === 'string'
            ? resolve(reader.result) : reject(new Error('Photo illisible'));
          reader.onerror = () => reject(new Error('Photo illisible'));
          reader.readAsDataURL(compressed);
        });
        setImageUrl(dataUrl);
        return;
      }
      const publicUrl = await uploadUserImage({
        bucket: 'product-images',
        userId: user.id,
        fileName: `${Date.now()}.webp`,
        file: compressed,
      });
      setImageUrl(publicUrl);
    } catch (err) {
      logError('upload', err, { details: { bucket: 'product-images' } });
      toast.error('La photo n’a pas pu être envoyée. Réessaie avec une connexion active.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = () => {
    if (uploading) return;
    if (!name.trim() || !price) {
      toast.error('Nom et prix sont obligatoires');
      return;
    }
    if (limitReached) {
      toast.error(`Formule ${plan ? PLANS[plan].label : ''} : ${productLimit} produits maximum`, {
        description: `Passe en ${PLANS[minPlanFor('stats')].label} pour des produits illimités.`,
      });
      navigate('/paiement');
      return;
    }
    const priceNum = parseInt(price, 10);
    if (isNaN(priceNum) || priceNum < 0) {
      toast.error('Prix invalide');
      return;
    }
    const stockNum = parseInt(stock || '0', 10);
    if (isNaN(stockNum) || stockNum < 0) {
      toast.error('Stock invalide');
      return;
    }

    if (isEdit) {
      updateProduct.mutate(
        { id, name, price: priceNum, stock: stockNum, description, image_url: imageUrl },
        {
          onSuccess: () => { toast.success('Produit mis à jour !'); navigate('/dashboard'); },
          onError: (err) => {
            if (looksLikeBackendDown(err)) {
              toast.error('Serveur indisponible. Réessaie quand la connexion revient.');
            } else {
              toast.error('Erreur');
            }
          },
        }
      );
    } else {
      // Mode hors ligne (sans backend ou compte local) : on enregistre localement + queue
      if (!isBackendAvailable() || !user) {
        addLocalProduct({ name, price: priceNum, description, image_url: imageUrl });
        enqueueProduct({ name, price: priceNum, description, image_url: imageUrl });
        toast.success('Produit enregistré hors ligne 📥', {
          description: 'Visible dans ton catalogue. Publié dès que le serveur répond.',
        });
        navigate('/dashboard');
        return;
      }
      addProduct.mutate(
        { seller_id: user.id, name, price: priceNum, stock: stockNum, description, image_url: imageUrl },
        {
          onSuccess: () => { toast.success('Produit ajouté ! 🎉'); navigate('/dashboard'); },
          onError: (err) => {
            if (looksLikeBackendDown(err)) {
              enqueueProduct({ name, price: priceNum, description, image_url: imageUrl });
              toast.success('Produit enregistré hors ligne 📥', {
                description: 'Il sera publié dès que le serveur répondra.',
              });
              navigate('/dashboard');
            } else {
              toast.error('Erreur');
            }
          },
        }
      );
    }
  };

  const handleDelete = () => {
    if (!id) return;
    if (confirm('Supprimer ce produit ?')) {
      deleteProduct.mutate(id, {
        onSuccess: () => { toast.success('Produit supprimé'); navigate('/dashboard'); },
      });
    }
  };

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="flex items-center gap-3 px-6 py-4">
        <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-foreground">
          {isEdit ? 'Modifier le produit' : 'Nouveau produit'}
        </h1>
      </div>

      <div className="px-6 space-y-6">
        <BackendStatusBanner />
        <OfflineQueueBanner />
        {productLimit !== null && !isEdit && (
          <div className={`rounded-xl border p-3 text-sm ${limitReached ? 'border-destructive/40 bg-destructive/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground'}`}>
            {limitReached
              ? `Tu as atteint la limite de ${productLimit} produits de ta formule. Passe en Pro pour des produits illimités.`
              : `${productCount}/${productLimit} produits utilisés sur ta formule.`}
          </div>
        )}

        {/* Photo */}
        <div className="space-y-2">
          {imageUrl ? (
            <img src={imageUrl} alt="Produit" className="w-full h-48 rounded-2xl object-cover" />
          ) : (
            <div className="w-full h-48 rounded-2xl bg-muted flex flex-col items-center justify-center gap-2 border-2 border-dashed border-border">
              <Camera className="w-10 h-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {uploading ? 'Upload...' : 'Ajouter une photo'}
              </p>
            </div>
          )}
          <Button type="button" variant="outline" className="w-full gap-2" disabled={uploading} onClick={() => photoInput.current?.click()}>
            <Camera className="w-4 h-4" />
            {uploading ? 'Envoi de la photo…' : imageUrl ? 'Remplacer la photo' : 'Ajouter une photo'}
          </Button>
          <input ref={photoInput} type="file" aria-label="Photo du produit" accept="image/*" className="hidden" onChange={uploadImage} disabled={uploading} />
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Nom du produit *</label>
            <Input
              placeholder="Ex: Tresse africaine"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-14 rounded-xl text-lg"
              maxLength={80}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Prix (FCFA) *</label>
            <Input
              type="number"
              inputMode="numeric"
              placeholder="5000"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="h-14 rounded-xl text-lg"
              min="0"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Quantité en stock *</label>
            <Input
              type="number"
              inputMode="numeric"
              placeholder="10"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="h-14 rounded-xl text-lg"
              min="0"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-medium">Description (optionnel)</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full h-8 gap-1"
                disabled={generating || !name.trim()}
                onClick={async () => {
                  setGenerating(true);
                  try {
                    const { data, error } = await supabase.functions.invoke('generate-product-description', {
                      body: { name, price, imageUrl },
                    });
                    let msg = (data as any)?.error;
                    if (error && !msg) {
                      try { msg = (await (error as any).context?.json())?.error; } catch { /* ignore */ }
                    }
                    if (error || msg) throw new Error(msg || 'La génération a échoué.');
                    setDescription((data as any).description);
                    toast.success('Description générée ✨');
                  } catch (e) {
                    toast.error((e as Error).message);
                  } finally {
                    setGenerating(false);
                  }
                }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {generating ? 'Rédaction…' : 'Rédiger avec l’IA'}
              </Button>
            </div>
            <Textarea
              placeholder="Décris ton produit..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-xl"
              rows={3}
              maxLength={300}
            />
          </div>
        </div>

        <Button
          onClick={handleSubmit}
          disabled={uploading || addProduct.isPending || updateProduct.isPending}
          className="w-full h-14 rounded-xl text-lg gap-2"
          size="lg"
        >
          <Save className="w-5 h-5" />
          {isEdit ? 'Mettre à jour' : 'Ajouter le produit'}
        </Button>

        {isEdit && (
          <Button
            onClick={handleDelete}
            variant="destructive"
            className="w-full h-14 rounded-xl text-lg gap-2"
            size="lg"
          >
            <Trash2 className="w-5 h-5" /> Supprimer
          </Button>
        )}
      </div>
    </div>
  );
}
