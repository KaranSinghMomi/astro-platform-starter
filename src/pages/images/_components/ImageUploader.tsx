import { useState, useEffect } from 'react';

type ImageInfo = {
    key: string;
    url: string;
    contentType: string;
    originalName: string;
};

export default function ImageUploader() {
    const [images, setImages] = useState<ImageInfo[]>([]);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchImages = async () => {
        try {
            const res = await fetch('/api/images');
            const data = await res.json();
            setImages(data.images || []);
        } catch {
            console.error('Failed to fetch images');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchImages();
    }, []);

    const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        const form = e.currentTarget;
        const fileInput = form.elements.namedItem('file') as HTMLInputElement;
        const file = fileInput?.files?.[0];

        if (!file) {
            setError('Please select a file');
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);

            const res = await fetch('/api/images', { method: 'POST', body: formData });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Upload failed');
                return;
            }

            setSuccess(`Image uploaded! Public URL: ${window.location.origin}${data.url}`);
            form.reset();
            fetchImages();
        } catch {
            setError('Upload failed. Please try again.');
        } finally {
            setUploading(false);
        }
    };

    const copyUrl = (url: string) => {
        const fullUrl = `${window.location.origin}${url}`;
        navigator.clipboard.writeText(fullUrl);
    };

    return (
        <div className="flex flex-col gap-8 md:flex-row">
            <div className="flex-1">
                <h2 className="mb-6">Upload Image</h2>
                <form onSubmit={handleUpload} className="flex flex-col gap-4">
                    <input
                        type="file"
                        name="file"
                        accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                        className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-content file:cursor-pointer hover:file:bg-primary/85"
                    />
                    <button type="submit" disabled={uploading} className="btn self-start">
                        {uploading ? 'Uploading...' : 'Upload'}
                    </button>
                </form>
                {error && (
                    <div className="mt-4 p-3 rounded bg-red-900/50 text-red-200 text-sm">{error}</div>
                )}
                {success && (
                    <div className="mt-4 p-3 rounded bg-green-900/50 text-green-200 text-sm break-all">
                        {success}
                    </div>
                )}
            </div>
            <div className="flex-1">
                <h2 className="mb-6">Uploaded Images</h2>
                {loading ? (
                    <p className="text-gray-400">Loading...</p>
                ) : images.length === 0 ? (
                    <p className="text-gray-400">No images uploaded yet.</p>
                ) : (
                    <div className="flex flex-col gap-4">
                        {images.map((img) => (
                            <div key={img.key} className="rounded bg-gray-900/50 p-3">
                                <img
                                    src={img.url}
                                    alt={img.originalName}
                                    className="max-h-48 rounded mb-2 object-contain"
                                />
                                <p className="text-sm text-gray-300 truncate">{img.originalName}</p>
                                <button
                                    onClick={() => copyUrl(img.url)}
                                    className="btn mt-2 text-xs"
                                    style={{
                                        '--btn-py': '0.375rem',
                                        '--btn-px': '0.75rem',
                                        '--btn-font-size': '0.75rem'
                                    } as React.CSSProperties}
                                >
                                    Copy Public URL
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
