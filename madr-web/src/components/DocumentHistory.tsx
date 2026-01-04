import React, { useState, useMemo } from 'react';
import { useStorage } from '../hooks/useStorage';
import type { Document } from '../services/storage';
import { speak } from '../services/tts';

interface DocumentHistoryProps {
  onDocumentSelect?: (doc: Document) => void;
}

const DocumentHistory: React.FC<DocumentHistoryProps> = ({ onDocumentSelect }) => {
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

    return [...filtered].sort((a, b) => {
      return sortOrder === 'newest' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp;
    });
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
    const text = doc.sceneDescription 
      ? `Scene: ${doc.sceneDescription}. Text: ${doc.ocrText || 'No text'}`
      : doc.ocrText || 'No content available';
    speak(text);
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      return 'Today ' + date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return `${days} days ago`;
    }
    
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  if (loading) {
    return (
      <div className="glass-card p-12 flex flex-col items-center justify-center min-h-[300px]" role="status" aria-live="polite">
        <div className="loader-orbit mb-6">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <p className="text-slate-400">Loading your documents...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with search */}
      <div className="glass-card p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="search"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-800/50 border border-slate-700/50 text-white placeholder-slate-500 rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 transition-all"
            />
          </div>
          
          {/* Sort */}
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
            className="bg-slate-800/50 border border-slate-700/50 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-indigo-500/50 cursor-pointer"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      {/* Documents list */}
      {filteredDocuments.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-slate-700 to-slate-800 rounded-3xl flex items-center justify-center">
            <span className="text-5xl">{searchQuery ? '🔍' : '📚'}</span>
          </div>
          <h3 className="text-xl font-bold text-white mb-2">
            {searchQuery ? 'No matches found' : 'No saved documents'}
          </h3>
          <p className="text-slate-400 max-w-sm mx-auto">
            {searchQuery 
              ? `No documents match "${searchQuery}". Try a different search term.`
              : 'Documents you capture and save will appear here for quick access.'
            }
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredDocuments.map((doc, index) => (
            <article 
              key={doc.id}
              className="glass-card group hover:border-indigo-500/30 transition-all duration-300"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex gap-4 p-4">
                {/* Thumbnail */}
                <div className="w-24 h-24 flex-shrink-0 rounded-xl overflow-hidden bg-gradient-to-br from-slate-700 to-slate-800">
                  {doc.thumbnail ? (
                    <img
                      src={URL.createObjectURL(doc.thumbnail)}
                      alt="Document thumbnail"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-500 text-3xl">
                      📄
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <time className="text-sm text-indigo-400 font-medium">
                      {formatDate(doc.timestamp)}
                    </time>
                  </div>
                  
                  <p className="text-slate-300 text-sm line-clamp-2 flex-1">
                    {doc.ocrText || doc.sceneDescription || 'No content extracted'}
                  </p>
                  
                  {/* Actions */}
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => handleReadAloud(doc)}
                      className="flex items-center gap-2 text-sm text-slate-400 hover:text-indigo-400 bg-slate-800/50 hover:bg-indigo-500/10 px-3 py-1.5 rounded-lg transition-all"
                      title="Read aloud"
                    >
                      <span>🔊</span>
                      <span className="hidden sm:inline">Listen</span>
                    </button>
                    
                    <button
                      onClick={() => onDocumentSelect?.(doc)}
                      className="flex items-center gap-2 text-sm text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-700/50 px-3 py-1.5 rounded-lg transition-all"
                      title="View details"
                    >
                      <span>👁️</span>
                      <span className="hidden sm:inline">View</span>
                    </button>
                    
                    <button
                      onClick={() => handleDelete(doc.id)}
                      disabled={isDeleting === doc.id}
                      className="flex items-center gap-2 text-sm text-slate-400 hover:text-rose-400 bg-slate-800/50 hover:bg-rose-500/10 px-3 py-1.5 rounded-lg transition-all disabled:opacity-50"
                      title="Delete"
                    >
                      <span>{isDeleting === doc.id ? '⏳' : '🗑️'}</span>
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Footer stats */}
      {documents.length > 0 && (
        <div className="glass-card p-4">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>
              Showing {filteredDocuments.length} of {documents.length} documents
            </span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                Stored locally
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentHistory;
