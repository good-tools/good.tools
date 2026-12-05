// Task pages built on the Image Converter: the same tool, opened with settings for one job.
import ImageConverter from './ImageConverter'

export const CompressImage = () => (
  <ImageConverter
    preset={{
      id: 'compress-image',
      format: 'same',
      quality: 70,
      palette: true,
      hint: 'JPEG, PNG, WebP or AVIF; it stays in its format unless you pick another. Compressed on your device; nothing is uploaded.',
    }}
  />
)

export const ResizeImage = () => (
  <ImageConverter
    preset={{
      id: 'resize-image',
      format: 'same',
      quality: 90,
      resizeMode: 'percentage',
      percentage: 50,
      hint: 'JPEG, PNG, WebP, GIF, TIFF, AVIF or HEIC. Resized on your device; nothing is uploaded.',
    }}
  />
)

export const HeicToJpg = () => (
  <ImageConverter
    preset={{
      id: 'heic-to-jpg',
      format: 'jpeg',
      quality: 90,
      hint: 'HEIC or HEIF photos from an iPhone or iPad. Converted on your device; nothing is uploaded.',
    }}
  />
)

export const WebpToPng = () => (
  <ImageConverter
    preset={{
      id: 'webp-to-png',
      format: 'png',
      hint: 'WebP images, including transparent ones. Converted on your device; nothing is uploaded.',
    }}
  />
)
