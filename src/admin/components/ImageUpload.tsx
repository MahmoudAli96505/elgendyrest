import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { adminUpload } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { placeholderDataUri } from '@/lib/data';

interface Props {
  url: string;
  onChange: (url: string) => void;
  token: string;
  maxSide?: number;
  hint?: string;
}

async function resizeImage(file: File, maxSide: number): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  if (scale >= 1) {
    bitmap.close();
    return file;
  }
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return file;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const keepPng = file.type === 'image/png';
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, keepPng ? 'image/png' : 'image/jpeg', 0.92));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, keepPng ? '.png' : '.jpg'), { type: keepPng ? 'image/png' : 'image/jpeg' });
}

export default function ImageUpload({ url, onChange, token, maxSide = 800, hint }: Props) {
  const { t } = useLang();
  const { showToast } = useToast();
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const resized = await resizeImage(file, maxSide);
      const res = await adminUpload(resized, token);
      onChange(res.url);
      showToast(t('saved'), 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-coal-200 bg-coal-50">
        {url ? (
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <img src={placeholderDataUri('?')} alt="" className="h-full w-full object-cover opacity-40" />
        )}
      </div>
      <div className="flex flex-col gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = '';
          }}
        />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} className="btn-secondary px-3 py-2 text-xs">
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
          {url ? t('replaceImage') : t('uploadImage')}
        </button>
        {hint && <span className="text-[11px] font-bold text-coal-400" dir="ltr">{t('recommendedSize')} · {hint}</span>}
        {url && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-red-500 hover:bg-red-50"
          >
            <Trash2 className="h-3 w-3" /> {t('removeImage')}
          </button>
        )}
      </div>
    </div>
  );
}
