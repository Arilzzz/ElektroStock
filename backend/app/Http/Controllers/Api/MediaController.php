<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\StoredFile;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    /**
     * Menyajikan file gambar dari database (stored_files) atau fallback disk public.
     */
    public function show(string $path)
    {
        $cleanPath = ltrim($path, '/');

        if ($cleanPath === '' || str_contains($cleanPath, '..')) {
            abort(404);
        }

        $storedFile = StoredFile::where('path', $cleanPath)->first();

        if ($storedFile) {
            $binary = base64_decode($storedFile->content, true);
            if ($binary === false) {
                abort(404);
            }

            return response($binary, 200, [
                'Content-Type' => $storedFile->mime_type,
                'Content-Length' => (string) strlen($binary),
                'Cache-Control' => 'public, max-age=31536000, immutable',
            ]);
        }

        if (Storage::disk('public')->exists($cleanPath)) {
            return response()->file(Storage::disk('public')->path($cleanPath));
        }

        abort(404);
    }
}
