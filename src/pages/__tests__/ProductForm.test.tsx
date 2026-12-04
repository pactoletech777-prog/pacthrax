import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  products: [{ id: 'sold-out', name: 'Sac', price: 2500, stock: 0, description: '', image_url: '/old.webp' }],
  upload: vi.fn(), update: vi.fn(),
}));
vi.mock('react-router', () => ({ useNavigate: () => vi.fn(), useParams: () => ({ id: 'sold-out' }) }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'seller' } }) }));
vi.mock('@/hooks/useLocalAccount', () => ({ useLocalAccount: () => null }));
vi.mock('@/hooks/usePlan', () => ({ useMyPlan: () => ({ plan: 'basic', productLimit: 10 }) }));
vi.mock('@/hooks/useProducts', () => ({
  useMyProducts: () => ({ data: mocks.products }),
  useAddProduct: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateProduct: () => ({ mutate: mocks.update, isPending: false }),
  useDeleteProduct: () => ({ mutate: vi.fn() }),
}));
vi.mock('@/lib/storage-upload', () => ({ uploadUserImage: mocks.upload }));
vi.mock('@/lib/image-utils', () => ({ compressImage: async (file: File) => file }));
vi.mock('@/lib/backend-status', () => ({ isBackendAvailable: () => true, looksLikeBackendDown: () => false }));
vi.mock('@/lib/error-log', () => ({ logError: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/components/BackendStatusBanner', () => ({ BackendStatusBanner: () => null }));
vi.mock('@/components/OfflineQueueBanner', () => ({ OfflineQueueBanner: () => null }));
import ProductForm from '../ProductForm';

describe('Modification de la photo après rupture de stock', () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.upload.mockResolvedValue('/new.webp'); });

  it('conserve la nouvelle photo et le réassort lors du rafraîchissement du catalogue', async () => {
    const { container, rerender } = render(<ProductForm />);
    const input = container.querySelector('input[type=file]');
    if (!input) throw new Error('Photo absente');
    fireEvent.change(input, { target: { files: [new File(['photo'], 'photo.png', { type: 'image/png' })] } });
    await waitFor(() => expect(mocks.upload).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByAltText('Produit')).toHaveAttribute('src', '/new.webp'));
    fireEvent.change(screen.getAllByRole('spinbutton')[1], { target: { value: '5' } });
    mocks.products = mocks.products.map(product => ({ ...product }));
    rerender(<ProductForm />);
    fireEvent.click(screen.getByRole('button', { name: 'Mettre à jour' }));
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ id: 'sold-out', image_url: '/new.webp', stock: 5 }), expect.any(Object));
  });

  it('ne sauvegarde pas l’ancienne photo pendant l’envoi de la nouvelle', async () => {
    let finish: (url: string) => void = () => {};
    mocks.upload.mockImplementation(() => new Promise<string>(resolve => { finish = resolve; }));
    const { container } = render(<ProductForm />);
    const input = container.querySelector('input[type=file]');
    if (!input) throw new Error('Photo absente');
    fireEvent.change(input, { target: { files: [new File(['photo'], 'photo.png')] } });
    await waitFor(() => expect(mocks.upload).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: /Mettre à jour|Envoi de la photo/ }));
    expect(mocks.update).not.toHaveBeenCalled();
    finish('/new.webp');
    await waitFor(() => expect(screen.getByAltText('Produit')).toHaveAttribute('src', '/new.webp'));
  });
});