import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, MessageCircle, Send, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Seo, SITE_URL } from '@/components/Seo';
import { LOCAL_SEO } from '@/lib/seo';
import { SiteFooter } from '@/components/SiteFooter';
import { buildContactWhatsAppUrl, contactSchema, CONTACT_SUBJECTS, SUPPORT_WHATSAPP } from '@/lib/contact';

export default function Contact() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState<string>(CONTACT_SUBJECTS[0]);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [opened, setOpened] = useState(false);
  const [link, setLink] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOpened(false);
    const parsed = contactSchema.safeParse({ name, phone: phone.replace(/[\s().-]/g, ''), subject, message });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map(issue => [issue.path[0], issue.message])));
      return;
    }
    setErrors({});
    const url = buildContactWhatsAppUrl(parsed.data);
    setLink(url);
    window.open(url, '_blank', 'noopener,noreferrer');
    setOpened(true);
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Seo title={LOCAL_SEO.contactTitle} description={LOCAL_SEO.contactDescription} path="/contact" jsonLd={{
        '@context': 'https://schema.org', '@type': 'ContactPage',
        '@id': `${SITE_URL}/contact#webpage`, url: `${SITE_URL}/contact`,
        name: LOCAL_SEO.contactTitle, description: LOCAL_SEO.contactDescription,
        inLanguage: 'fr', about: { '@id': `${SITE_URL}/#organization` },
      }} />
      <header className="border-b px-6 py-4">
        <nav aria-label="Navigation contact" className="mx-auto max-w-4xl flex items-center justify-between gap-3">
          <Button asChild variant="ghost" className="normal-case tracking-normal"><Link to="/"><ArrowLeft />Accueil</Link></Button>
          <ShoppingBag className="text-primary h-6 w-6" aria-hidden="true" />
        </nav>
      </header>
      <main className="flex-1 mx-auto w-full max-w-4xl px-6 py-10 sm:py-14">
        <p className="text-primary font-semibold mb-3">Contact & assistance</p>
        <h1 className="text-3xl sm:text-4xl font-bold break-words">PACTHRAX STORE</h1>
        <p className="text-muted-foreground mt-4 max-w-xl text-lg">Une question avant de vous lancer ? Parlons de votre boutique.</p>
        <div className="grid md:grid-cols-[1fr_1.4fr] gap-10 mt-10">
          <section aria-labelledby="support-title" className="space-y-5">
            <MessageCircle className="w-9 h-9 text-primary" aria-hidden="true" />
            <h2 id="support-title" className="text-xl font-semibold">À votre écoute</h2>
            <p className="text-muted-foreground">Assistance aux vendeurs du Bénin et d’Afrique de l’Ouest : création de boutique, formules et paiement SasPay.</p>
            <Button asChild variant="outline" className="normal-case tracking-normal h-auto py-3 whitespace-normal">
              <a href={`https://wa.me/${SUPPORT_WHATSAPP}`} target="_blank" rel="noopener noreferrer"><MessageCircle />+229 01 40 32 73 73</a>
            </Button>
          </section>
          <section aria-labelledby="form-title">
            <h2 id="form-title" className="text-xl font-semibold mb-6">Votre demande</h2>
            <form onSubmit={submit} noValidate className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="contact-name">Votre nom</Label>
                <Input id="contact-name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} maxLength={100} required aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} />
                {errors.name && <p id="name-error" className="text-sm text-destructive">{errors.name}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-phone">Votre numéro WhatsApp</Label>
                <Input id="contact-phone" type="tel" autoComplete="tel" placeholder="+229 01 97 00 00 00" value={phone} onChange={e => setPhone(e.target.value)} maxLength={25} required aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'phone-error' : undefined} />
                {errors.phone && <p id="phone-error" className="text-sm text-destructive">{errors.phone}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-subject">Sujet</Label>
                <Select value={subject} onValueChange={setSubject}><SelectTrigger id="contact-subject"><SelectValue /></SelectTrigger><SelectContent>{CONTACT_SUBJECTS.map(item => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-message">Votre message</Label>
                <Textarea id="contact-message" rows={5} value={message} onChange={e => setMessage(e.target.value)} maxLength={1000} required aria-invalid={!!errors.message} aria-describedby={errors.message ? 'message-error' : undefined} />
                {errors.message && <p id="message-error" className="text-sm text-destructive">{errors.message}</p>}
              </div>
              <p className="text-xs text-muted-foreground">Votre demande sera partagée avec notre assistance via WhatsApp. <Link to="/confidentialite" className="underline underline-offset-4">Confidentialité</Link></p>
              <Button type="submit" className="w-full min-h-12 h-auto py-3 normal-case tracking-normal whitespace-normal"><Send />Continuer sur WhatsApp</Button>
              {opened && <div role="status" className="text-sm text-muted-foreground space-y-2"><p>Votre message est prêt. Confirmez son envoi dans WhatsApp.</p><Button asChild variant="outline" className="normal-case tracking-normal"><a href={link} target="_blank" rel="noopener noreferrer">Ouvrir WhatsApp</a></Button></div>}
            </form>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}