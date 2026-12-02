<?php

namespace App\Services;

use App\Models\StoredFile;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class FileStorageService
{
    /**
     * Simpan gambar ke database (aman untuk serverless read-only seperti Vercel)
     * dan kembalikan path relatifnya (mis. "products/uuid.png").
     */
    public function store(UploadedFile $file, string $directory): string
    {
        $directory = trim($directory, '/');
        $extension = strtolower($file->getClientOriginalExtension() ?: $file->guessExtension() ?: 'png');
        $filename = Str::uuid()->toString() . '.' . $extension;
        $path = "{$directory}/{$filename}";

        $rawContent = file_get_contents($file->getRealPath());

        StoredFile::updateOrCreate(
            ['path' => $path],
            [
                'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
                'size' => strlen($rawContent),
                'content' => base64_encode($rawContent),
            ]
        );

        return $path;
    }

    /**
     * Hapus file dari database dan disk public (jika writable / ada).
     */
    public function delete(?string $path): void
    {
        if (!$path) {
            return;
        }

        $cleanPath = ltrim($path, '/');
        StoredFile::where('path', $cleanPath)->delete();

        try {
            if (is_writable(storage_path('app/public')) && Storage::disk('public')->exists($cleanPath)) {
                Storage::disk('public')->delete($cleanPath);
            }
        } catch (\Throwable) {
            // Abaikan error filesystem pada lingkungan serverless read-only
        }
    }
}
