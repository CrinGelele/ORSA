import React from 'react'

const UPLOAD_ACCEPT =
  'image/*,.fits,.fit,.fts,application/fits,application/octet-stream'

interface ImagePreviewSource {
  image_url: string | null
  is_fits?: boolean
  file_name: string
  filter_name?: string | null
}

interface ImagePreviewProps {
  image: ImagePreviewSource
  className?: string
  imgClassName?: string
}

export const imageUploadAccept = UPLOAD_ACCEPT

const ImagePreview: React.FC<ImagePreviewProps> = ({
  image,
  className = 'h-full w-full',
  imgClassName = 'h-full w-full object-cover',
}) => {
  if (image.image_url) {
    return (
      <img
        src={image.image_url}
        alt={image.file_name}
        className={imgClassName}
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
      />
    )
  }

  return (
    <div
      className={`flex flex-col items-center justify-center bg-gradient-to-br from-gray-900 to-gray-950 px-2 text-center ${className}`}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wide text-purple-400/90">
        {image.is_fits ? 'FITS' : '—'}
      </span>
      <span className="mt-1 max-w-full truncate text-[9px] text-purple-500/70">
        {image.filter_name || image.file_name}
      </span>
    </div>
  )
}

export default ImagePreview
