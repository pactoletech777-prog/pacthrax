import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  profile: { id: 'profile', business_name: 'Boutique Test', whatsapp_number: '+2290140327373', slug: 'existing-shop', cover_url: '', welcome_message: '' },
  upload: vi.fn(), update: vi.fn(),
}));
vi.mock('react-router', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'seller' } }) }));
vi.mock('@/hooks/useProfile', () => ({ useProfile: () => ({ data: mocks.profile }), useUpdateProfile: () => ({ mutate: mocks.update, isPending: false }) }));
vi.mock('@/hooks/useBackendAvailable', () => ({ useBackendAvailable: () => true }));
vi.mock('@/hooks/useLocalAccount', () => ({ useLocalAccount: () => null, useLocalProfile: () => null }));
vi.mock('@/lib/storage-upload', () => ({ uploadUserImage: mocks.upload }));
vi.mock('@/lib/image-utils', () => ({ compressImage: async (file: File) => file, shortSlug: () => 'changed-slug' }));
vi.mock('@/lib/error-log', () => ({ logError: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/components/BackendStatusBanner', () => ({ BackendStatusBanner: () => null }));
vi.mock('@/components/OfflineQueueBanner', () => ({ OfflineQueueBanner: () => null }));
vi.mock('@/components/SyncRetryCard', () => ({ SyncRetryCard: () => null }));
import Profile from '../Profile';

describe('Sauvegarde de la couverture boutique', () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.upload.mockResolvedValue('/cover.webp'); });

  it('sauvegarde photo et message sans perdre le brouillon ni changer le lien existant', async () => {
    const { rerender } = render(<Profile />);
    fireEvent.change(screen.getByLabelText('Photo de couverture'), { target: { files: [new File(['photo'], 'cover.png', { type: 'image/png' })] } });
    await waitFor(() => expect(mocks.upload).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByLabelText('Message de bienvenue'), { target: { value: 'Bienvenue à tous !' } });
    mocks.profile = { ...mocks.profile };
    rerender(<Profile />);
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }));
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ cover_url: '/cover.webp', welcome_message: 'Bienvenue à tous !', slug: 'existing-shop' }), expect.any(Object));
    expect(mocks.upload).toHaveBeenCalledWith(expect.objectContaining({ bucket: 'seller-logos', userId: 'seller' }));
  });

  it('empêche la sauvegarde pendant le transfert de couverture', async () => {
    let finish: (url: string) => void = () => {};
    mocks.upload.mockImplementation(() => new Promise<string>(resolve => { finish = resolve; }));
    render(<Profile />);
    fireEvent.change(screen.getByLabelText('Photo de couverture'), { target: { files: [new File(['photo'], 'cover.png', { type: 'image/png' })] } });
    await waitFor(() => expect(mocks.upload).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }));
    expect(mocks.update).not.toHaveBeenCalled();
    finish('/cover.webp');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sauvegarder' })).toBeEnabled());
  });
});