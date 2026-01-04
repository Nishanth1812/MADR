import { useState, useMemo } from 'react';
import { useStorage } from '../hooks/useStorage';
import type { Document } from '../services/storage';
import { speak } from '../services/tts';
import { SearchIcon, VolumeIcon, EyeIcon, TrashIcon, DocumentIcon, HistoryIcon } from './Icons';

interface DocumentHistoryProps {
  onDocumentSelect?: (doc: Document) => void;
}

const DocumentHistory = ({ onDocumentSelect }: DocumentHistoryProps) => {
  const { documents, loading, deleteDocument } = useStorage();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const filteredDocuments = useMemo(() => {
    let filtered = documents;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(doc => 
        doc.ocrText.toLowerCase().includes(query) ||
        doc.sceneDescription.toLowerCase().includes(query)
      );
    }
    return [...filtered].sort((a, b) => 
      sortOrder === 'newest' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp
    );
  }, [documents, searchQuery, sortOrder]);

  const handleDelete = async (id: string) => {
    setIsDeleting(id);
    try {
      await deleteDocument(id);
    } finally {
      setIsDeleting(null);
    }
  };

  const handleReadAloud = (doc: Document) => {
    speak(doc.sceneDescription ? `${doc.sceneDescription}. ${doc.ocrText}` : doc.ocrText || 'No content');
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  if (loading) {
    return (
      <div className="card card-glow p-16 flex flex-col items-center justify-center min-h-[300px]">
        <div className="spinner spinner-lg mb-4"></div>
        <p className="text-[var(--text-muted)]">Loading documents...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Search */}
      <div className="card p-4">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <SearchIcon className="icon absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input pl-11"
            />
          </div>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
            className="input select w-auto"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>

      {/* Documents */}
      {filteredDocuments.length === 0 ? (
        <div className="card card-glow p-16 text-center">
          <div className="w-20 h-20 rounded-2xl bg-[var(--bg-elevated)] flex items-center justify-center mx-auto mb-6 border border-[var(--border-subtle)]">
            {searchQuery ? <SearchIcon className="icon-xl text-[var(--text-muted)]" /> : <HistoryIcon className="icon-xl text-[var(--text-muted)]" />}
          </div>
          <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">
            {searchQuery ? 'No matches' : 'No documents'}
          </h3>
          <p className="text-sm text-[var(--text-muted)] max-w-xs mx-auto">
            {searchQuery ? `Nothing matches "${searchQuery}"` : 'Saved documents will appear here'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDocuments.map((doc) => (
            <article key={doc.id} className="card card-hover p-4">
              <div className="flex gap-4">
                <div className="w-20 h-20 flex-shrink-0 thumbnail">
                  {doc.thumbnail ? (
                    <img src={URL.createObjectURL(doc.thumbnail)} alt="" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <DocumentIcon className="icon-lg text-[var(--text-muted)]" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <time className="text-xs font-medium text-[var(--text-accent)]">{formatDate(doc.timestamp)}</time>
                  <p className="text-sm text-[var(--text-secondary)] mt-1 line-clamp-2">
                    {doc.ocrText || doc.sceneDescription || 'No content'}
                  </p>
                  
                  <div className="flex gap-1 mt-3">
                    <button
                      onClick={() => handleReadAloud(doc)}
                      className="btn btn-ghost btn-icon"
                      title="Read aloud"
                    >
                      <VolumeIcon className="icon-sm" />
                    </button>
                    <button
                      onClick={() => onDocumentSelect?.(doc)}
                      className="btn btn-ghost btn-icon"
                      title="View"
                    >
                      <EyeIcon className="icon-sm" />
                    </button>
                    <button
                      onClick={() => handleDelete(doc.id)}
                      disabled={isDeleting === doc.id}
                      className="btn btn-ghost btn-icon text-[var(--error)]"
                      title="Delete"
                    >
                      {isDeleting === doc.id ? <span className="spinner"></span> : <TrashIcon className="icon-sm" />}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {documents.length > 0 && (
        <p className="text-center text-sm text-[var(--text-muted)] py-2">
          {filteredDocuments.length} of {documents.length} documents
        </p>
      )}
    </div>
  );
};

export default DocumentHistory;
