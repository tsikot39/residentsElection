import { v2 as cloudinary } from 'cloudinary';
import env from '../config/env.js';

let cloudinaryConfigured = false;

// Configure Cloudinary if credentials are available
if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
  cloudinaryConfigured = true;
  console.log('✅ Cloudinary file storage initialized');
} else {
  console.log('⚠️  Cloudinary not configured - using local file storage');
}

export interface UploadOptions {
  folder?: string;
  transformation?: any;
  resource_type?: 'auto' | 'image' | 'video' | 'raw';
}

export interface UploadResult {
  success: boolean;
  url?: string;
  publicId?: string;
  error?: string;
}

/**
 * Upload a file to Cloudinary
 * @param buffer - File buffer
 * @param filename - Original filename
 * @param options - Upload options
 */
export async function uploadToCloudinary(
  buffer: Buffer,
  filename: string,
  options: UploadOptions = {}
): Promise<UploadResult> {
  if (!cloudinaryConfigured) {
    return {
      success: false,
      error: 'Cloudinary not configured. Set CLOUDINARY_* environment variables.',
    };
  }

  return new Promise((resolve) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder || 'residents-election',
        public_id: filename.split('.')[0], // Use filename without extension
        resource_type: options.resource_type || 'auto',
        transformation: options.transformation,
      },
      (error, result) => {
        if (error) {
          console.error('❌ Cloudinary upload error:', error);
          resolve({
            success: false,
            error: error.message,
          });
        } else {
          resolve({
            success: true,
            url: result!.secure_url,
            publicId: result!.public_id,
          });
        }
      }
    );

    uploadStream.end(buffer);
  });
}

/**
 * Delete a file from Cloudinary
 * @param publicId - Public ID of the file to delete
 */
export async function deleteFromCloudinary(publicId: string): Promise<UploadResult> {
  if (!cloudinaryConfigured) {
    return {
      success: false,
      error: 'Cloudinary not configured',
    };
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return {
      success: result.result === 'ok',
    };
  } catch (error: any) {
    console.error('❌ Cloudinary delete error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get optimized image URL with transformations
 */
export function getOptimizedImageUrl(publicId: string, width?: number, height?: number): string {
  if (!cloudinaryConfigured) {
    return '';
  }

  return cloudinary.url(publicId, {
    transformation: [
      { width, height, crop: 'fill', gravity: 'face' },
      { quality: 'auto', fetch_format: 'auto' },
    ],
  });
}

export { cloudinary, cloudinaryConfigured };
