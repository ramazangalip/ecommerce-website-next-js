import { NextRequest, NextResponse } from 'next/server';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { isAdminAuthenticated } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
};

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Lütfen bir görsel dosyası seçin.' },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Görsel boyutu 0 ile 5 MB arasında olmalıdır.' },
        { status: 400 }
      );
    }

    const extFromMime = ALLOWED_MIME_EXT[file.type];
    const extFromName = path.extname(file.name).replace('.', '').toLowerCase();
    const ext =
      extFromMime ||
      (['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(extFromName)
        ? extFromName === 'jpeg'
          ? 'jpg'
          : extFromName
        : '');

    if (!ext) {
      return NextResponse.json(
        { error: 'Yalnızca PNG, JPG, WEBP veya SVG görseller yüklenebilir.' },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products');
    await mkdir(uploadDir, { recursive: true });

    const safeBase = path
      .basename(file.name, path.extname(file.name))
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'urun';

    const filename = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}.${ext}`;
    const targetPath = path.join(uploadDir, filename);

    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(targetPath, bytes);

    return NextResponse.json({
      url: `/uploads/products/${filename}`,
      filename,
    });
  } catch (error) {
    console.error('POST /api/admin/upload error:', error);
    return NextResponse.json(
      { error: 'Görsel yüklenirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
