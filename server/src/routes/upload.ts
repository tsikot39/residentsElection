import { FastifyInstance } from 'fastify';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { uploadToCloudinary, deleteFromCloudinary, cloudinaryConfigured } from '../config/storage.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create uploads directory if it doesn't exist
const UPLOADS_DIR = path.join(__dirname, '../../uploads/candidates');

export async function uploadRoutes(fastify: FastifyInstance) {
  // Ensure uploads directory exists (for local fallback)
  await fs.mkdir(UPLOADS_DIR, { recursive: true });

  // Upload candidate photo
  fastify.post('/candidate-photo', {
    preHandler: authenticate,
  }, async (request: AuthRequest, reply) => {
    try {
      const data = await request.file();

      if (!data) {
        return reply.code(400).send({ error: 'No file uploaded' });
      }

      // Validate file type
      const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedMimes.includes(data.mimetype)) {
        return reply.code(400).send({ 
          error: 'Invalid file type. Only JPG, PNG, GIF, and WebP images are allowed' 
        });
      }

      // Validate file size (max 5MB)
      const MAX_SIZE = 5 * 1024 * 1024;
      const buffer = await data.toBuffer();
      if (buffer.length > MAX_SIZE) {
        return reply.code(400).send({ 
          error: 'File too large. Maximum size is 5MB' 
        });
      }

      const userId = request.user?.userId;
      const timestamp = Date.now();
      const extension = path.extname(data.filename);
      const filename = `${userId}-${timestamp}${extension}`;

      // Use Cloudinary if configured, otherwise fallback to local storage
      if (cloudinaryConfigured) {
        const result = await uploadToCloudinary(buffer, filename, {
          folder: 'residents-election/candidates',
          transformation: { width: 800, height: 800, crop: 'limit', quality: 'auto' },
        });

        if (!result.success) {
          return reply.code(500).send({ error: result.error || 'Upload failed' });
        }

        return {
          success: true,
          photoUrl: result.url,
          publicId: result.publicId,
          message: 'Photo uploaded successfully to cloud storage',
        };
      } else {
        // Local storage fallback
        const filepath = path.join(UPLOADS_DIR, filename);
        await fs.writeFile(filepath, buffer);
        const photoUrl = `/uploads/candidates/${filename}`;

        return {
          success: true,
          photoUrl,
          message: 'Photo uploaded successfully (local storage)',
        };
      }
    } catch (error) {
      console.error('Upload error:', error);
      return reply.code(500).send({ error: 'Failed to upload file' });
    }
  });

  // Delete candidate photo
  fastify.delete('/candidate-photo', {
    preHandler: authenticate,
  }, async (request: AuthRequest, reply) => {
    try {
      const { photoUrl, publicId } = request.body as { photoUrl: string; publicId?: string };

      if (!photoUrl) {
        return reply.code(400).send({ error: 'Photo URL required' });
      }

      // If Cloudinary is configured and publicId is provided, delete from cloud
      if (cloudinaryConfigured && publicId) {
        const result = await deleteFromCloudinary(publicId);
        
        if (!result.success) {
          return reply.code(500).send({ error: result.error || 'Failed to delete from cloud' });
        }

        return {
          success: true,
          message: 'Photo deleted successfully from cloud storage',
        };
      } else {
        // Local storage fallback
        const filename = path.basename(photoUrl);
        const filepath = path.join(UPLOADS_DIR, filename);

        // Verify file belongs to user
        const userId = request.user?.userId;
        if (!filename.startsWith(userId!)) {
          return reply.code(403).send({ error: 'Unauthorized' });
        }

        // Delete file
        try {
          await fs.unlink(filepath);
        } catch (err) {
          // File doesn't exist or already deleted
          console.error('File delete error:', err);
        }

        return {
          success: true,
          message: 'Photo deleted successfully (local storage)',
        };
      }
    } catch (error) {
      console.error('Delete error:', error);
      return reply.code(500).send({ error: 'Failed to delete file' });
    }
  });
}
