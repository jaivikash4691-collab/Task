import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, Trash2, Check, X, Tag } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { CATEGORY_COLOR_SWATCHES } from './TaskConstants';

export function CategoryModal({ open, categories, onClose, onCategoriesChanged }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [color, setColor] = useState(CATEGORY_COLOR_SWATCHES[0]);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('#C5FF4A');

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await api.post('/categories', { name: name.trim(), color });
      setName('');
      toast.success('Category created.');
      await onCategoriesChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (id) => {
    if (!editName.trim()) return;
    try {
      await api.put(`/categories/${id}`, { name: editName.trim(), color: editColor });
      setEditingId(null);
      toast.success('Category updated.');
      await onCategoriesChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id, catName) => {
    try {
      await api.delete(`/categories/${id}`);
      toast.success(`Removed "${catName}".`);
      await onCategoriesChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-lg border p-6 shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="mb-5 flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center border border-[#C5FF4A]/40 bg-[#C5FF4A]/10 text-[#C5FF4A]">
                  <Tag className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-mono-tech text-[10px] tracking-[0.2em] uppercase" style={{ color: 'var(--text-muted)' }}>
                    TAXONOMY STUDIO
                  </p>
                  <h3 className="font-display text-lg font-semibold">Manage Categories</h3>
                </div>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 opacity-60 hover:opacity-100" aria-label="Close modal">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mb-5 space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="New category label (e.g. Research)..."
                  className="flex-1 border bg-transparent px-3.5 py-2.5 text-sm outline-none transition focus:border-[#C5FF4A]"
                  style={{ borderColor: 'var(--border-strong)' }}
                />
                <button
                  type="submit"
                  disabled={submitting || !name.trim()}
                  className="inline-flex items-center gap-1.5 bg-[#C5FF4A] px-4 py-2.5 text-sm font-semibold text-[#101014] transition hover:brightness-105 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
                  Swatch:
                </span>
                {CATEGORY_COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    className={`h-5 w-5 border transition ${color === swatch ? 'scale-115 ring-2 ring-[#F5F1E8]' : 'opacity-70 hover:opacity-100'}`}
                    style={{ backgroundColor: swatch, borderColor: 'var(--border-strong)' }}
                    aria-label={`Select color ${swatch}`}
                  />
                ))}
              </div>
            </form>

            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {categories.length === 0 ? (
                <p className="py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  No categories yet. Create one above.
                </p>
              ) : (
                categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-3 border px-3.5 py-2.5"
                    style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-primary)' }}
                  >
                    {editingId === cat.id ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="color"
                          value={editColor}
                          onChange={(e) => setEditColor(e.target.value)}
                          className="h-7 w-7 cursor-pointer border-0 bg-transparent p-0"
                        />
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 border bg-transparent px-2.5 py-1 text-sm outline-none focus:border-[#C5FF4A]"
                          style={{ borderColor: 'var(--border-strong)' }}
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(cat.id)}
                          className="p-1.5 text-[#C5FF4A] hover:opacity-80"
                          aria-label="Save category"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1.5 opacity-60 hover:opacity-100"
                          aria-label="Cancel edit"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(cat.id);
                            setEditName(cat.name);
                            setEditColor(cat.color);
                          }}
                          className="flex flex-1 items-center gap-3 text-left"
                        >
                          <span className="h-3 w-3 shrink-0" style={{ backgroundColor: cat.color }} />
                          <span className="text-sm font-medium">{cat.name}</span>
                          <span className="font-mono-tech text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            ({cat.task_count || 0})
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat.id, cat.name)}
                          className="p-1.5 text-[#FF796C] opacity-75 transition hover:opacity-100"
                          aria-label={`Delete category ${cat.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
