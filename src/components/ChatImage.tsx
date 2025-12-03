import React, { useState, useEffect } from 'react';
import { getMedia } from '../lib/db';

interface ChatImageProps {
  mediaId: string;
  alt?: string;
}

const ChatImage: React.FC<ChatImageProps> = ({ mediaId, alt = "Image" }) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let objectUrl: string | null = null;

    const loadImage = async () => {
      try {
        const blob = await getMedia(mediaId);
        if (blob) {
          objectUrl = URL.createObjectURL(blob);
          setImageUrl(objectUrl);
        }
      } catch (err) {
        console.error("Failed to load image", err);
      } finally {
        setLoading(false);
      }
    };

    loadImage();

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [mediaId]);

  if (loading) {
    return <div className="w-48 h-48 bg-gray-200 animate-pulse flex items-center justify-center text-gray-400">Loading...</div>;
  }

  if (!imageUrl) {
    return <div className="w-48 h-48 bg-gray-200 flex items-center justify-center text-red-400">Error</div>;
  }

  return (
    <div className="relative">
        <img 
            src={imageUrl} 
            alt={alt} 
            className="max-w-full rounded-lg select-none pointer-events-auto" 
            onContextMenu={(e) => e.preventDefault()}
            draggable={false}
        />
    </div>
  );
};

export default ChatImage;



