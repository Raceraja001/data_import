import { create } from 'zustand';
import type { 
  ImportSession, 
  ColumnMapping, 
  ImportExecution, 
  ImportProgress,
  ImportError 
} from '@/types';

interface ETLState {
  // Current session state
  currentSession: ImportSession | null;
  columnMappings: ColumnMapping[];
  currentExecution: ImportExecution | null;
  importProgress: ImportProgress | null;
  
  // UI state
  isUploading: boolean;
  uploadProgress: number;
  isImporting: boolean;
  errors: ImportError[];
  
  // Actions
  setCurrentSession: (session: ImportSession | null) => void;
  setColumnMappings: (mappings: ColumnMapping[]) => void;
  addColumnMapping: (mapping: ColumnMapping) => void;
  updateColumnMapping: (id: string, updates: Partial<ColumnMapping>) => void;
  removeColumnMapping: (id: string) => void;
  setCurrentExecution: (execution: ImportExecution | null) => void;
  setImportProgress: (progress: ImportProgress | null) => void;
  setUploadState: (isUploading: boolean, progress?: number) => void;
  setImportState: (isImporting: boolean) => void;
  addError: (error: ImportError) => void;
  clearErrors: () => void;
  reset: () => void;
}

export const useETLStore = create<ETLState>((set, get) => ({
  // Initial state
  currentSession: null,
  columnMappings: [],
  currentExecution: null,
  importProgress: null,
  isUploading: false,
  uploadProgress: 0,
  isImporting: false,
  errors: [],
  
  // Actions
  setCurrentSession: (session) => {
    set({ currentSession: session });
  },
  
  setColumnMappings: (mappings) => {
    set({ columnMappings: mappings });
  },
  
  addColumnMapping: (mapping) => {
    const { columnMappings } = get();
    set({ columnMappings: [...columnMappings, mapping] });
  },
  
  updateColumnMapping: (id, updates) => {
    const { columnMappings } = get();
    const updatedMappings = columnMappings.map(mapping =>
      mapping.id === id ? { ...mapping, ...updates } : mapping
    );
    set({ columnMappings: updatedMappings });
  },
  
  removeColumnMapping: (id) => {
    const { columnMappings } = get();
    const filteredMappings = columnMappings.filter(mapping => mapping.id !== id);
    set({ columnMappings: filteredMappings });
  },
  
  setCurrentExecution: (execution) => {
    set({ currentExecution: execution });
  },
  
  setImportProgress: (progress) => {
    set({ importProgress: progress });
  },
  
  setUploadState: (isUploading, progress = 0) => {
    set({ isUploading, uploadProgress: progress });
  },
  
  setImportState: (isImporting) => {
    set({ isImporting });
  },
  
  addError: (error) => {
    const { errors } = get();
    set({ errors: [...errors, error] });
  },
  
  clearErrors: () => {
    set({ errors: [] });
  },
  
  reset: () => {
    set({
      currentSession: null,
      columnMappings: [],
      currentExecution: null,
      importProgress: null,
      isUploading: false,
      uploadProgress: 0,
      isImporting: false,
      errors: [],
    });
  },
}));