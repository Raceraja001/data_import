/**
 * File Upload Hook
 * 
 * Custom hook for managing file uploads with the ETL service backend.
 * Provides upload functionality, progress tracking, and error handling.
 */

import { useState, useCallback } from 'react';
import { message } from 'antd';

interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

interface FileUploadResult {
  success: boolean;
  fileId?: string;
  fileName?: string;
  filePath?: string;
  metadata?: {
    sheets: string[];
    totalRows: number;
    totalColumns: number;
    previewData: any[][];
    columnInfo: Array<{
      name: string;
      dataType: string;
      sampleValues: any[];
      nullCount: number;
      uniqueCount: number;
    }>;
  };
  error?: string;
}

interface UseFileUploadOptions {
  baseUrl?: string;
  onProgress?: (progress: UploadProgress) => void;
  onSuccess?: (result: FileUploadResult) => void;
  onError?: (error: string) => void;
}

interface UseFileUploadReturn {
  uploadFile: (file: File, sessionId?: string) => Promise<FileUploadResult>;
  isUploading: boolean;
  progress: UploadProgress | null;
  error: string | null;
  reset: () => void;
}

export const useFileUpload = (options: UseFileUploadOptions = {}): UseFileUploadReturn => {
  const {
    baseUrl = 'http://localhost:8001/api/v1',
    onProgress,
    onSuccess,
    onError
  } = options;

  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = useCallback(async (file: File, sessionId?: string): Promise<FileUploadResult> => {
    setIsUploading(true);
    setError(null);
    setProgress({ loaded: 0, total: file.size, percentage: 0 });

    try {
      // Get auth token from localStorage or context
      const authToken = localStorage.getItem('authToken');
      if (!authToken) {
        throw new Error('Authentication token not found');
      }

      // Create form data
      const formData = new FormData();
      formData.append('file', file);
      if (sessionId) {
        formData.append('session_id', sessionId);
      }

      // Create XMLHttpRequest for progress tracking
      const xhr = new XMLHttpRequest();
      
      return new Promise<FileUploadResult>((resolve, reject) => {
        // Track upload progress
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const progressData = {
              loaded: event.loaded,
              total: event.total,
              percentage: Math.round((event.loaded / event.total) * 100)
            };
            
            setProgress(progressData);
            if (onProgress) {
              onProgress(progressData);
            }
          }
        });

        // Handle successful response
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response = JSON.parse(xhr.responseText);
              const result: FileUploadResult = {
                success: true,
                fileId: response.file_id,
                fileName: response.file_name,
                filePath: response.file_path,
                metadata: response.metadata
              };

              setProgress({ loaded: file.size, total: file.size, percentage: 100 });
              
              if (onSuccess) {
                onSuccess(result);
              }
              
              message.success(`File "${file.name}" uploaded successfully`);
              resolve(result);
            } catch (parseError) {
              const errorMsg = 'Failed to parse server response';
              setError(errorMsg);
              if (onError) {
                onError(errorMsg);
              }
              message.error(errorMsg);
              reject(new Error(errorMsg));
            }
          } else {
            let errorMsg = `Upload failed with status ${xhr.status}`;
            
            try {
              const errorResponse = JSON.parse(xhr.responseText);
              errorMsg = errorResponse.message || errorResponse.error || errorMsg;
            } catch {
              // Use default error message if response is not JSON
            }
            
            setError(errorMsg);
            if (onError) {
              onError(errorMsg);
            }
            message.error(errorMsg);
            reject(new Error(errorMsg));
          }
        });

        // Handle network errors
        xhr.addEventListener('error', () => {
          const errorMsg = 'Network error occurred during upload';
          setError(errorMsg);
          if (onError) {
            onError(errorMsg);
          }
          message.error(errorMsg);
          reject(new Error(errorMsg));
        });

        // Handle upload abortion
        xhr.addEventListener('abort', () => {
          const errorMsg = 'Upload was cancelled';
          setError(errorMsg);
          if (onError) {
            onError(errorMsg);
          }
          message.warning(errorMsg);
          reject(new Error(errorMsg));
        });

        // Handle timeout
        xhr.addEventListener('timeout', () => {
          const errorMsg = 'Upload timed out';
          setError(errorMsg);
          if (onError) {
            onError(errorMsg);
          }
          message.error(errorMsg);
          reject(new Error(errorMsg));
        });

        // Configure and send request
        xhr.open('POST', `${baseUrl}/upload/file`);
        xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
        xhr.timeout = 300000; // 5 minutes timeout
        xhr.send(formData);
      });

    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMsg);
      if (onError) {
        onError(errorMsg);
      }
      message.error(errorMsg);
      throw err;
    } finally {
      setIsUploading(false);
    }
  }, [baseUrl, onProgress, onSuccess, onError]);

  const reset = useCallback(() => {
    setIsUploading(false);
    setProgress(null);
    setError(null);
  }, []);

  return {
    uploadFile,
    isUploading,
    progress,
    error,
    reset
  };
};

// Additional hook for batch file uploads
export const useBatchFileUpload = (options: UseFileUploadOptions = {}) => {
  const [uploadQueue, setUploadQueue] = useState<File[]>([]);
  const [currentUpload, setCurrentUpload] = useState<File | null>(null);
  const [completedUploads, setCompletedUploads] = useState<FileUploadResult[]>([]);
  const [failedUploads, setFailedUploads] = useState<Array<{ file: File; error: string }>>([]);

  const { uploadFile, isUploading, progress, error } = useFileUpload({
    ...options,
    onSuccess: (result) => {
      setCompletedUploads(prev => [...prev, result]);
      if (options.onSuccess) {
        options.onSuccess(result);
      }
    },
    onError: (error) => {
      if (currentUpload) {
        setFailedUploads(prev => [...prev, { file: currentUpload, error }]);
      }
      if (options.onError) {
        options.onError(error);
      }
    }
  });

  const addToQueue = useCallback((files: File[]) => {
    setUploadQueue(prev => [...prev, ...files]);
  }, []);

  const processQueue = useCallback(async () => {
    if (uploadQueue.length === 0 || isUploading) {
      return;
    }

    const [nextFile, ...remainingFiles] = uploadQueue;
    setCurrentUpload(nextFile);
    setUploadQueue(remainingFiles);

    try {
      await uploadFile(nextFile);
    } catch (error) {
      // Error is already handled in the hook
    } finally {
      setCurrentUpload(null);
      
      // Process next file in queue
      if (remainingFiles.length > 0) {
        setTimeout(() => processQueue(), 1000); // Small delay between uploads
      }
    }
  }, [uploadQueue, isUploading, uploadFile]);

  const clearQueue = useCallback(() => {
    setUploadQueue([]);
    setCurrentUpload(null);
  }, []);

  const retryFailed = useCallback(() => {
    const filesToRetry = failedUploads.map(item => item.file);
    setFailedUploads([]);
    addToQueue(filesToRetry);
  }, [failedUploads, addToQueue]);

  return {
    addToQueue,
    processQueue,
    clearQueue,
    retryFailed,
    uploadQueue,
    currentUpload,
    completedUploads,
    failedUploads,
    isUploading,
    progress,
    error,
    queueLength: uploadQueue.length,
    isQueueEmpty: uploadQueue.length === 0
  };
};