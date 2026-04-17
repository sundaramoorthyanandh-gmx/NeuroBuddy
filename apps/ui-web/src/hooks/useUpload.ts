import { useState, useCallback, useEffect } from 'react';
import { uploadAPI } from '../services/api';

export interface UploadedDocument {
  id: string;
  original_filename: string;
  file_type: string;
  file_size: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  created_at: string;
  error_message?: string;
}

export function useUpload() {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    try {
      const { data } = await uploadAPI.listDocuments();
      setDocuments(data.documents);
    } catch {
      setError('Failed to load documents');
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const uploadFile = useCallback(
    async (file: File): Promise<{ documentId: string } | null> => {
      setIsUploading(true);
      setError(null);

      try {
        const { data } = await uploadAPI.uploadFile(file);

        // Optimistic UI update
        setDocuments((prev) => [
          {
            id: data.documentId,
            original_filename: file.name,
            file_type: file.name.split('.').pop() ?? 'unknown',
            file_size: file.size,
            status: 'pending',
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);

        return { documentId: data.documentId };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Upload failed';
        setError(msg);
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    []
  );

  const deleteDocument = useCallback(async (id: string) => {
    try {
      await uploadAPI.deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch {
      setError('Failed to delete document');
    }
  }, []);

  return { documents, isUploading, error, uploadFile, deleteDocument, loadDocuments };
}
