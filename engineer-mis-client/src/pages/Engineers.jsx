import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, X, ChevronLeft, ChevronRight,
  PlusCircle, Trash2,
} from 'lucide-react';
import { engineersAPI } from '../services/api';
import { useAuth }      from '../context/AuthContext';
import Button           from '../components/ui/Button';
import Modal            from '../components/ui/Modal';
import Badge            from '../components/ui/Badge';
import { TableSkeleton } from '../components/ui/Skeleton';
import EmptyState        from '../components/shared/EmptyState';
import ConfirmDialog     from '../components/shared/ConfirmDialog';
import FilterPanel       from '../components/shared/FilterPanel';
import EngineerDetailModal from '../components/shared/EngineerDetailModal';
import toast from 'react-hot-toast';

// ── Constants ─────────────────────────────────────────────────────────────────

const LIMIT = 15;

const AVAILABILITY_OPTS = [
  'Available', 'On Project', 'In Notice Period',
  'On Bench', 'On Leave', 'Resigned', 'Other',
];
const ATTITUDE_OPTS    = ['', 'Excellent', 'Good', 'Average', 'Poor'];
const COMM_OPTS        = ['', 'Excellent', 'Good', 'Average', 'Poor'];

// ── Predefined custom fields ──────────────────────────────────────────────────
const CUSTOM_FIELD_DEFS = [
  // ── Availability & Joining ──────────────────────────────────────────────────
  { key: 'Notice Period',        type: 'number', placeholder: 'Days (e.g. 30)',           suffix: 'days'  },
  { key: 'Availability Date',    type: 'date',   placeholder: '',                          suffix: null    },
  { key: 'Last Working Day',     type: 'date',   placeholder: '',                          suffix: null    },
  { key: 'Joining Status',       type: 'text',   placeholder: 'e.g. Immediate, 1 Month',  suffix: null    },
  { key: 'Interview Availability', type: 'text', placeholder: 'e.g. Weekdays after 6 PM', suffix: null    },
  // ── Company & Employment ────────────────────────────────────────────────────
  { key: 'Current Company',      type: 'text',   placeholder: 'Company name',              suffix: null    },
  { key: 'Employment Type',      type: 'select', options: ['Contract','Full-time','Part-time','Freelance','C2H'], placeholder: null },
  { key: 'Years in Company',     type: 'number', placeholder: 'e.g. 2',                   suffix: 'yrs'   },
  { key: 'Client Name',          type: 'text',   placeholder: 'Current/last client',       suffix: null    },
  { key: 'Project Name',         type: 'text',   placeholder: 'Current/last project',      suffix: null    },
  { key: 'Project End Date',     type: 'date',   placeholder: '',                          suffix: null    },
  // ── Compensation ────────────────────────────────────────────────────────────
  { key: 'Current CTC',          type: 'number', placeholder: 'e.g. 12',                  suffix: 'LPA'   },
  { key: 'Expected CTC',         type: 'number', placeholder: 'e.g. 15',                  suffix: 'LPA'   },
  { key: 'Current Rate',         type: 'number', placeholder: 'e.g. 900',                 suffix: '₹/hr'  },
  { key: 'Expected Rate',        type: 'number', placeholder: 'e.g. 1200',                suffix: '₹/hr'  },
  // ── Skills & Qualifications ─────────────────────────────────────────────────
  { key: 'Certification',        type: 'text',   placeholder: 'e.g. CCNA, AWS SAA',       suffix: null    },
  { key: 'Education',            type: 'text',   placeholder: 'e.g. B.E. Computer',       suffix: null    },
  { key: 'Languages Known',      type: 'text',   placeholder: 'e.g. English, Hindi',      suffix: null    },
  // ── Work Preferences ────────────────────────────────────────────────────────
  { key: 'Work Mode',            type: 'select', options: ['Remote','Hybrid','Onsite'],    placeholder: null },
  { key: 'Shift Preference',     type: 'select', options: ['Day','Night','Flexible'],      placeholder: null },
  { key: 'Current Location',     type: 'text',   placeholder: 'City, State',              suffix: null    },
  { key: 'Location Preference',  type: 'text',   placeholder: 'e.g. Mumbai, Any',         suffix: null    },
  { key: 'Relocation',           type: 'select', options: ['Yes','No','Negotiable'],       placeholder: null },
  // ── Sourcing & Pipeline ─────────────────────────────────────────────────────
  { key: 'Source',               type: 'select', options: ['LinkedIn','Portal','Referral','Direct','Agency','Other'], placeholder: null },
  { key: 'Interview Round',      type: 'select', options: ['Screening','L1','L2','HR','Final','On Hold'], placeholder: null },
  { key: 'Interview Status',     type: 'select', options: ['Scheduled','Cleared','Rejected','No Show','On Hold'], placeholder: null },
  { key: 'Offer Status',         type: 'select', options: ['Not Offered','Offered','Accepted','Declined','Revoked'], placeholder: null },
  // ── Compliance ──────────────────────────────────────────────────────────────
  { key: 'BGV Status',           type: 'select', options: ['Pending','Clear','Failed','Not Initiated'], placeholder: null },
  { key: 'Visa / Work Permit',   type: 'text',   placeholder: 'e.g. H1B, PR, Citizen',   suffix: null    },
  { key: 'Passport',             type: 'select', options: ['Yes','No','Applied'],          placeholder: null },
  // ── Demographics ────────────────────────────────────────────────────────────
  { key: 'Gender',               type: 'select', options: ['Male','Female','Other','Prefer not to say'], placeholder: null },
  { key: 'Date of Birth',        type: 'date',   placeholder: '',                          suffix: null    },
  // ── Custom (free-text label) ────────────────────────────────────────────────
  { key: '__custom__',           type: 'custom', placeholder: 'Field label',               suffix: null    },
];

const EMPTY_SKILL = { category: '', vendor: '', product: '' };

const EMPTY_FORM = {
  name: '', contact: '', linkedin: '',
  rate: '', communication: '', attitude: '', availability: 'Available',
  experienceYears: '', oemExperienceYears: '',
  skills: [{ ...EMPTY_SKILL }],
  notes: '',
  customFields: [],
};

// ── US Engineer constants ─────────────────────────────────────────────────────

const TIMEZONE_OPTS = ['EST', 'CST', 'MST', 'PST', 'HST', 'AKST', 'Other'];
const VISA_OPTS     = [
  '', 'US Citizen', 'Green Card', 'H1B', 'H4 EAD', 'OPT', 'CPT',
  'TN Visa', 'EAD', 'L1', 'L2 EAD', 'Other',
];
const RATE_TYPE_OPTS       = ['C2C', 'W2', '1099'];
const US_AVAILABILITY_OPTS = ['Available', 'On Project', 'Notice Period', 'On Bench', 'Other'];
const US_OEM_OPTS          = ['', 'Yes', 'No'];

const EMPTY_US_FORM = {
  name: '', contact: '', email: '', linkedin: '',
  location: '', timezone: 'EST',
  visaStatus: '',
  rate: '', rateType: 'C2C',
  availability: 'Available',
  experienceYears: '', oemExperience: '',
  communication: '', attitude: '',
  skills: [{ ...EMPTY_SKILL }],
  notes: '',
  customFields: [],
};

// ── Badge color helpers ───────────────────────────────────────────────────────

const attitudeBadge = v => ({ Excellent: 'green', Good: 'blue', Average: 'yellow', Poor: 'red' }[v] ?? 'slate');
const availBadge    = v => ({
  Available:          'green',
  'On Project':       'blue',
  'In Notice Period': 'yellow',
  'On Bench':         'yellow',
  'On Leave':         'slate',
  Resigned:           'red',
}[v] ?? 'slate');

// ── Filter helpers ────────────────────────────────────────────────────────────

const EMPTY_FILTERS = {
  engineerType: 'all',
  category: [], vendor: [], product: [],
  availability: [], minExp: undefined, maxExp: undefined,
};

function countActiveFilters(f) {
  return (
    f.category.length + f.vendor.length + f.product.length +
    f.availability.length +
    (f.minExp !== undefined ? 1 : 0) + (f.maxExp !== undefined ? 1 : 0) +
    (f.engineerType && f.engineerType !== 'all' ? 1 : 0)
  );
}

function filtersToParams(f) {
  const p = {};
  if (f.category.length)                        p.category     = f.category.join(',');
  if (f.vendor.length)                          p.vendor       = f.vendor.join(',');
  if (f.product.length)                         p.product      = f.product.join(',');
  if (f.availability.length)                    p.availability = f.availability.join(',');
  if (f.minExp !== undefined)                   p.minExp       = f.minExp;
  if (f.maxExp !== undefined)                   p.maxExp       = f.maxExp;
  if (f.engineerType && f.engineerType !== 'all') p.engineerType = f.engineerType;
  return p;
}

// ── Engineers page ────────────────────────────────────────────────────────────

export default function Engineers() {
  const { user } = useAuth();
  const isAdmin       = user?.role === 'admin';
  const isContributor = user?.role === 'contributor';
  const canCreate     = isAdmin || isContributor;

  // Contributor can edit only profiles they created; admin can edit all
  const canEdit = (eng) =>
    isAdmin || (isContributor && String(eng.createdBy) === String(user?.id));

  // ── Data ──────────────────────────────────────────────────────────────────
  const [engineers, setEngineers] = useState([]);
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(1);
  const [loading, setLoading]     = useState(true);

  // ── Filter options (from /engineers/filters) ──────────────────────────────
  const [filterOptions, setFilterOptions]   = useState({});
  const [optionsLoading, setOptionsLoading] = useState(true);

  // ── Active filters ────────────────────────────────────────────────────────
  const [filters, setFilters]       = useState(EMPTY_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch]           = useState('');

  // ── Modal ─────────────────────────────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing]     = useState(null);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);

  // ── US Engineer Modal ─────────────────────────────────────────────────────
  const [usModalOpen, setUsModalOpen] = useState(false);
  const [usEditing, setUsEditing]     = useState(null);
  const [usForm, setUsForm]           = useState(EMPTY_US_FORM);
  const [usSaving, setUsSaving]       = useState(false);

  // ── Delete ────────────────────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting]         = useState(false);

  // ── Detail view ───────────────────────────────────────────────────────────
  const [viewTarget, setViewTarget] = useState(null);

  // ── Debounce search ───────────────────────────────────────────────────────
  const debounceRef = useRef(null);
  const handleSearchChange = e => {
    const val = e.target.value;
    setSearchInput(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setSearch(val); setPage(1); }, 300);
  };
  const clearSearch = () => { setSearchInput(''); setSearch(''); setPage(1); };

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [filters]);

  // ── Fetch engineers ───────────────────────────────────────────────────────
  const fetchEngineers = useCallback(() => {
    setLoading(true);
    const params = { page, limit: LIMIT, ...filtersToParams(filters) };
    if (search) params.search = search;

    engineersAPI.getAll(params)
      .then(r => { setEngineers(r.data.data ?? []); setTotal(r.data.count ?? 0); })
      .catch(() => { toast.error('Failed to load engineers'); setEngineers([]); })
      .finally(() => setLoading(false));
  }, [page, search, filters]);

  useEffect(() => { fetchEngineers(); }, [fetchEngineers]);

  // ── Load filter options once ──────────────────────────────────────────────
  useEffect(() => {
    setOptionsLoading(true);
    engineersAPI.getFilters()
      .then(r => setFilterOptions(r.data.data ?? {}))
      .catch(() => {})
      .finally(() => setOptionsLoading(false));
  }, []);

  // ── Modal helpers ─────────────────────────────────────────────────────────
  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openCreateUS = () => {
    setUsEditing(null);
    setUsForm(EMPTY_US_FORM);
    setUsModalOpen(true);
  };

  const openEdit = eng => {
    if (eng.engineerType === 'US') {
      setUsEditing(eng);
      setUsForm({
        name:           eng.name           ?? '',
        contact:        eng.contact        ?? '',
        email:          eng.email          ?? '',
        linkedin:       eng.linkedin       ?? '',
        location:       eng.location       ?? '',
        timezone:       eng.timezone       ?? 'EST',
        visaStatus:     eng.visaStatus     ?? '',
        rate:           eng.rate           ?? '',
        rateType:       eng.rateType       ?? 'C2C',
        availability:   eng.availability   ?? 'Available',
        experienceYears: eng.experienceYears ?? '',
        oemExperience:  eng.oemExperience  ?? '',
        communication:  eng.communication  ?? '',
        attitude:       eng.attitude       ?? '',
        skills: (eng.skills ?? [{ ...EMPTY_SKILL }]).map(s => ({
          category: s.category ?? '',
          vendor:   s.vendor   ?? '',
          product:  s.product  ?? '',
        })),
        notes: eng.notes ?? '',
        customFields: (eng.customFields ?? []).map(cf => {
          const def = CUSTOM_FIELD_DEFS.find(d => d.key === cf.key);
          return { key: cf.key, value: cf.value ?? '', type: def ? def.type : 'custom' };
        }),
      });
      setUsModalOpen(true);
      return;
    }
    setEditing(eng);
    setForm({
      name:               eng.name               ?? '',
      contact:            eng.contact            ?? '',
      linkedin:           eng.linkedin           ?? '',
      rate:               eng.rate               ?? '',
      communication:      eng.communication      ?? '',
      attitude:           eng.attitude           ?? '',
      availability:       eng.availability       ?? 'Available',
      experienceYears:    eng.experienceYears    ?? '',
      oemExperienceYears: eng.oemExperienceYears ?? '',
      skills: (eng.skills ?? [{ ...EMPTY_SKILL }]).map(s => ({
        category: s.category ?? '',
        vendor:   s.vendor   ?? '',
        product:  s.product  ?? '',
      })),
      notes:        eng.notes         ?? '',
      customFields: (eng.customFields ?? []).map(cf => {
        const def = CUSTOM_FIELD_DEFS.find(d => d.key === cf.key);
        return { key: cf.key, value: cf.value ?? '', type: def ? def.type : 'custom' };
      }),
    });
    setModalOpen(true);
  };

  // ── Skill helpers (Indian) ────────────────────────────────────────────────
  const addSkill    = () => setForm(f => ({ ...f, skills: [...f.skills, { ...EMPTY_SKILL }] }));
  const removeSkill = i  => setForm(f => ({ ...f, skills: f.skills.filter((_, j) => j !== i) }));
  const updateSkill = (i, field, value) =>
    setForm(f => ({ ...f, skills: f.skills.map((s, j) => j === i ? { ...s, [field]: value } : s) }));

  // ── Skill helpers (US) ────────────────────────────────────────────────────
  const addUsSkill    = () => setUsForm(f => ({ ...f, skills: [...f.skills, { ...EMPTY_SKILL }] }));
  const removeUsSkill = i  => setUsForm(f => ({ ...f, skills: f.skills.filter((_, j) => j !== i) }));
  const updateUsSkill = (i, field, value) =>
    setUsForm(f => ({ ...f, skills: f.skills.map((s, j) => j === i ? { ...s, [field]: value } : s) }));

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!form.name.trim())    { toast.error('Name is required');    return; }
    if (!form.contact.trim()) { toast.error('Contact is required'); return; }
    if (!form.rate)           { toast.error('Rate is required');    return; }
    if (!form.experienceYears && form.experienceYears !== 0) {
      toast.error('Experience is required'); return;
    }
    if (!form.oemExperienceYears) {
      toast.error('OEM Experience is required'); return;
    }

    const validSkills = form.skills.filter(s => s.vendor.trim() && s.category.trim());
    if (!validSkills.length) {
      toast.error('At least one skill entry with Vendor + Category is required');
      return;
    }

    // Validate custom fields — custom type needs a label; all need a value
    const blankLabel = form.customFields.some(cf => !cf.key.trim());
    if (blankLabel) { toast.error('Custom field label cannot be empty'); return; }
    const blankValue = form.customFields.some(cf => !cf.value.trim());
    if (blankValue) { toast.error('All added fields must have a value'); return; }

    setSaving(true);
    try {
      const payload = {
        engineerType:       'IN',
        name:               form.name.trim(),
        contact:            form.contact.trim(),
        linkedin:           form.linkedin.trim()        || null,
        rate:               Number(form.rate),
        communication:      form.communication          || null,
        attitude:           form.attitude               || null,
        availability:       form.availability,
        experienceYears:    Number(form.experienceYears),
        oemExperienceYears: form.oemExperienceYears,
        skills: validSkills.map(s => ({
          category: s.category.trim(),
          vendor:   s.vendor.trim(),
          product:  s.product.trim() || null,
        })),
        notes:        form.notes.trim() || null,
        customFields: form.customFields
          .filter(cf => cf.key.trim() && cf.value.trim())
          .map(cf => ({ key: cf.key.trim(), value: cf.value.trim() })),
      };

      if (editing) {
        await engineersAPI.update(editing._id, payload);
        toast.success('Engineer updated');
      } else {
        await engineersAPI.create(payload);
        toast.success('Engineer added');
      }

      setModalOpen(false);
      setEditing(null);
      fetchEngineers();
      // Refresh filter options after write
      engineersAPI.getFilters().then(r => setFilterOptions(r.data.data ?? {})).catch(() => {});
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  // ── Save US Engineer ──────────────────────────────────────────────────────
  const handleSaveUS = async () => {
    if (!usForm.name.trim())    { toast.error('Name is required');        return; }
    if (!usForm.contact.trim()) { toast.error('Contact is required');     return; }
    if (!usForm.visaStatus)     { toast.error('Visa status is required'); return; }
    if (!usForm.rate)           { toast.error('Rate is required');        return; }
    if (!usForm.experienceYears && usForm.experienceYears !== 0) {
      toast.error('Experience is required'); return;
    }
    if (!usForm.oemExperience) { toast.error('OEM Experience is required'); return; }

    const validSkills = usForm.skills.filter(s => s.vendor.trim() && s.category.trim());
    if (!validSkills.length) {
      toast.error('At least one skill entry with Vendor + Category is required');
      return;
    }

    const blankLabel = usForm.customFields.some(cf => !cf.key.trim());
    if (blankLabel) { toast.error('Custom field label cannot be empty'); return; }
    const blankValue = usForm.customFields.some(cf => !cf.value.trim());
    if (blankValue) { toast.error('All added fields must have a value'); return; }

    setUsSaving(true);
    try {
      const payload = {
        engineerType:    'US',
        name:            usForm.name.trim(),
        contact:         usForm.contact.trim(),
        email:           usForm.email.trim()       || null,
        linkedin:        usForm.linkedin.trim()    || null,
        location:        usForm.location.trim()    || null,
        timezone:        usForm.timezone           || null,
        visaStatus:      usForm.visaStatus,
        rate:            Number(usForm.rate),
        rateType:        usForm.rateType,
        availability:    usForm.availability,
        experienceYears: Number(usForm.experienceYears),
        oemExperience:   usForm.oemExperience,
        communication:   usForm.communication   || null,
        attitude:        usForm.attitude        || null,
        skills: validSkills.map(s => ({
          category: s.category.trim(),
          vendor:   s.vendor.trim(),
          product:  s.product.trim() || null,
        })),
        notes: usForm.notes.trim() || null,
        customFields: usForm.customFields
          .filter(cf => cf.key.trim() && cf.value.trim())
          .map(cf => ({ key: cf.key.trim(), value: cf.value.trim() })),
      };

      if (usEditing) {
        await engineersAPI.update(usEditing._id, payload);
        toast.success('Engineer updated');
      } else {
        await engineersAPI.create(payload);
        toast.success('US Engineer added');
      }

      setUsModalOpen(false);
      setUsEditing(null);
      fetchEngineers();
      engineersAPI.getFilters().then(r => setFilterOptions(r.data.data ?? {})).catch(() => {});
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Save failed');
    } finally {
      setUsSaving(false);
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    setDeleting(true);
    try {
      await engineersAPI.remove(deleteTarget._id);
      toast.success('Engineer deleted');
      setDeleteTarget(null);
      const newTotal = total - 1;
      const maxPage  = Math.max(1, Math.ceil(newTotal / LIMIT));
      if (page > maxPage) setPage(maxPage);
      else fetchEngineers();
    } catch { toast.error('Delete failed'); }
    finally  { setDeleting(false); }
  };

  const totalPages   = Math.max(1, Math.ceil(total / LIMIT));
  const activeFilters = countActiveFilters(filters);
  const hasSearch    = !!search;
  const hasAnyFilter = activeFilters > 0 || hasSearch;

  const clearAllFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSearchInput(''); setSearch('');
    setPage(1);
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4 md:space-y-5">

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-th-fg">Engineers</h2>
          <p className="text-sm text-th-muted mt-0.5">
            {loading
              ? 'Loading…'
              : `${total} record${total !== 1 ? 's' : ''}${hasAnyFilter ? ' (filtered)' : ''}`}
          </p>
        </div>
        {canCreate && (
          <div className="flex items-center gap-2">
            <Button onClick={openCreate} size="sm">
              <Plus size={14} className="mr-1.5" /> Add Indian Engineer
            </Button>
            <Button onClick={openCreateUS} size="sm" variant="secondary">
              <Plus size={14} className="mr-1.5" /> Add US Engineer
            </Button>
          </div>
        )}
      </div>

      {/* Search bar */}
      <div className="relative max-w-lg">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-th-subtle pointer-events-none" />
        <input
          className="input-base pl-9 w-full text-sm"
          placeholder="Search by name, vendor, technology, category…"
          value={searchInput}
          onChange={handleSearchChange}
        />
        {searchInput && (
          <button onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-th-subtle hover:text-th-fg">
            <X size={12} />
          </button>
        )}
      </div>

      {/* Active filter pills */}
      {activeFilters > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(filters).map(([key, val]) => {
            if (!val || (Array.isArray(val) && !val.length)) return null;

            // engineerType is a string, not an array — skip 'all' (no pill needed)
            if (key === 'engineerType') {
              if (val === 'all') return null;
              return (
                <span key="engineerType" className="flex items-center gap-1 text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full">
                  {val === 'IN' ? '🇮🇳 Indian' : '🇺🇸 US'}
                  <button onClick={() => setFilters(f => ({ ...f, engineerType: 'all' }))} className="hover:text-indigo-200">
                    <X size={9} />
                  </button>
                </span>
              );
            }

            if (key === 'minExp' || key === 'maxExp') {
              if (key === 'minExp') {
                return (
                  <span key="exp" className="flex items-center gap-1 text-[10px] bg-th-card-alt text-th-fg2 border border-th-border px-2 py-0.5 rounded-full">
                    Exp: {filters.minExp ?? 0}–{filters.maxExp ?? '∞'} yrs
                    <button onClick={() => setFilters(f => ({ ...f, minExp: undefined, maxExp: undefined }))} className="hover:text-th-fg">
                      <X size={9} />
                    </button>
                  </span>
                );
              }
              return null;
            }

            if (!Array.isArray(val)) return null;
            const labels = { category: 'Technology', vendor: 'Vendor', product: 'Sub Tech', availability: 'Avail' };
            return val.map(v => (
              <span key={`${key}-${v}`} className="flex items-center gap-1 text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full">
                {labels[key]}: {v}
                <button onClick={() => setFilters(f => ({ ...f, [key]: f[key].filter(x => x !== v) }))} className="hover:text-blue-200">
                  <X size={9} />
                </button>
              </span>
            ));
          })}
          <button onClick={clearAllFilters} className="text-[10px] text-th-muted hover:text-th-fg px-2 py-0.5 rounded-full hover:bg-th-hover transition-colors flex items-center gap-1">
            <X size={9} /> Clear all
          </button>
        </div>
      )}

      {/* ── Inline filter bar ─────────────────────────────────────────────── */}
      <FilterPanel
        options={filterOptions}
        filters={filters}
        onChange={partial => setFilters(f => ({ ...f, ...partial }))}
        loading={optionsLoading}
        activeCount={activeFilters}
        onClear={() => setFilters(EMPTY_FILTERS)}
      />

      {/* ── Engineer list ──────────────────────────────────────────────────── */}
      <div className="space-y-4">

          {/* Desktop table */}
          <div className="hidden sm:block glass rounded-xl overflow-hidden">
            {loading ? (
              <TableSkeleton rows={8} cols={isAdmin ? 7 : 6} />
            ) : engineers.length === 0 ? (
              <EmptyState
                title={hasAnyFilter ? 'No engineers match your filters' : 'No engineers yet'}
                description={hasAnyFilter ? 'Try adjusting or clearing your filters.' : 'Add your first engineer or upload a spreadsheet.'}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[860px]">
                  <thead>
                    <tr className="border-b border-th-border text-xs text-th-subtle uppercase tracking-wider">
                      <th className="text-left px-3 py-3 font-medium w-36">Name</th>
                      <th className="text-left px-3 py-3 font-medium w-48">Primary Skill</th>
                      <th className="text-left px-3 py-3 font-medium w-28">Availability</th>
                      <th className="text-right px-3 py-3 font-medium w-14">Exp</th>
                      <th className="text-center px-3 py-3 font-medium w-14">OEM</th>
                      <th className="text-right px-3 py-3 font-medium w-20">Rate/hr</th>
                      <th className="text-left px-3 py-3 font-medium w-20">Comm</th>
                      <th className="text-left px-3 py-3 font-medium w-20">Attitude</th>
                      {(isAdmin || isContributor) && <th className="px-3 py-3 w-20" />}
                    </tr>
                  </thead>
                  <tbody>
                    <AnimatePresence mode="popLayout">
                      {engineers.map((eng, i) => {
                        const primary = eng.skills?.[0];
                        return (
                          <motion.tr
                            key={eng._id}
                            layout
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ delay: i * 0.02, duration: 0.18 }}
                            onClick={() => setViewTarget(eng)}
                            className="border-b border-th-border hover:bg-th-hover transition-colors cursor-pointer"
                          >
                            <td className="px-3 py-3 w-36 max-w-[144px]">
                              <div className="font-medium text-th-fg2 truncate" title={eng.name}>{eng.name}</div>
                              {eng.skills?.length > 1 && (
                                <div className="text-xs text-th-subtle mt-0.5">
                                  <span className="text-[10px] bg-th-card-alt text-th-subtle px-1.5 py-0.5 rounded">
                                    +{eng.skills.length - 1} skills
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-3 w-48 max-w-[192px]">
                              {primary ? (
                                <div className="space-y-1.5 min-w-0">
                                  {primary.product && (
                                    <div className="text-th-fg2 text-xs leading-snug line-clamp-1" title={primary.product}>
                                      {primary.product}
                                    </div>
                                  )}
                                  <div className="flex flex-wrap gap-1">
                                    {primary.vendor && (
                                      <span className="inline-block text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded-full truncate max-w-[80px]" title={primary.vendor}>
                                        {primary.vendor}
                                      </span>
                                    )}
                                    {primary.category && (
                                      <span className="inline-block text-[10px] bg-th-card-alt text-th-muted border border-th-border px-1.5 py-0.5 rounded-full truncate max-w-[80px]" title={primary.category}>
                                        {primary.category}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ) : <span className="text-th-subtle">—</span>}
                            </td>
                            <td className="px-3 py-3 w-28">
                              <Badge color={availBadge(eng.availability)}>{eng.availability ?? '—'}</Badge>
                            </td>
                            <td className="px-3 py-3 w-14 text-right text-th-fg2">
                              {eng.experienceYears != null ? `${eng.experienceYears}y` : '—'}
                            </td>
                            <td className="px-3 py-3 w-14 text-center">
                              {(() => {
                                const val = eng.oemExperienceYears ?? eng.oemExperience;
                                if (!val && val !== 0) return <span className="text-th-subtle">—</span>;
                                return (
                                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                    val === 'Yes' || val === true
                                      ? 'bg-green-500/20 text-green-600 dark:text-green-400'
                                      : val === 'No' || val === false
                                        ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                                        : 'bg-th-card-alt text-th-muted'
                                  }`}>{String(val)}</span>
                                );
                              })()}
                            </td>
                            <td className="px-3 py-3 w-20 text-right text-th-fg2 text-xs">
                              {eng.rate
                                ? `${eng.engineerType === 'US' ? '$' : '₹'}${eng.rate.toLocaleString()}`
                                : '—'}
                            </td>
                            <td className="px-3 py-3 w-20">
                              {eng.communication
                                ? <Badge color={attitudeBadge(eng.communication)}>{eng.communication}</Badge>
                                : <span className="text-th-subtle">—</span>}
                            </td>
                            <td className="px-3 py-3 w-20">
                              {eng.attitude
                                ? <Badge color={attitudeBadge(eng.attitude)}>{eng.attitude}</Badge>
                                : <span className="text-th-subtle">—</span>}
                            </td>
                            {(isAdmin || isContributor) && (
                              <td className="px-3 py-3 w-20" onClick={e => e.stopPropagation()}>
                                <div className="flex items-center gap-1.5 justify-end">
                                  {canEdit(eng) && (
                                    <button onClick={() => openEdit(eng)} className="text-xs text-th-muted hover:text-th-fg transition-colors px-1.5 py-1 rounded hover:bg-th-card-alt">Edit</button>
                                  )}
                                  {isAdmin && (
                                    <button onClick={() => setDeleteTarget(eng)} className="text-xs text-red-500 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors px-1.5 py-1 rounded hover:bg-red-500/10">Del</button>
                                  )}
                                </div>
                              </td>
                            )}
                          </motion.tr>
                        );
                      })}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden space-y-3">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="glass rounded-xl p-4 animate-pulse space-y-2">
                    <div className="h-4 bg-white/5 rounded w-1/2" />
                    <div className="h-3 bg-white/5 rounded w-1/3" />
                  </div>
                ))}
              </div>
            ) : engineers.length === 0 ? (
              <EmptyState
                title={hasAnyFilter ? 'No engineers match your filters' : 'No engineers yet'}
                description="Try adjusting your filters or add a new engineer."
              />
            ) : (
              <AnimatePresence>
                {engineers.map((eng, i) => {
                  const primary = eng.skills?.[0];
                  return (
                    <motion.div
                      key={eng._id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: i * 0.03 }}
                      onClick={() => setViewTarget(eng)}
                      className="glass rounded-xl p-4 space-y-3 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-th-fg2 truncate" title={eng.name}>{eng.name}</p>
                          {primary && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {primary.vendor && (
                                <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded-full max-w-[100px] truncate" title={primary.vendor}>
                                  {primary.vendor}
                                </span>
                              )}
                              {primary.category && (
                                <span className="text-[10px] bg-th-card-alt text-th-muted border border-th-border px-1.5 py-0.5 rounded-full max-w-[100px] truncate" title={primary.category}>
                                  {primary.category}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <Badge color={availBadge(eng.availability)} size="sm">{eng.availability}</Badge>
                      </div>
                      {primary?.product && (
                        <p className="text-xs text-th-muted line-clamp-2" title={primary.product}>{primary.product}</p>
                      )}
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div><span className="text-th-subtle">Experience</span><p className="text-th-fg2 mt-0.5">{eng.experienceYears != null ? `${eng.experienceYears} yr` : '—'}</p></div>
                        <div><span className="text-th-subtle">Rate/hr</span><p className="text-th-fg2 mt-0.5">{eng.rate ? `${eng.engineerType === 'US' ? '$' : '₹'}${eng.rate.toLocaleString()}` : '—'}</p></div>
                        <div>
                          <span className="text-th-subtle">OEM Exp</span>
                          <p className="mt-0.5">
                            {(() => {
                              const val = eng.oemExperienceYears ?? eng.oemExperience;
                              if (!val && val !== 0) return <span className="text-th-subtle">—</span>;
                              return (
                                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                  val === 'Yes' ? 'bg-green-500/20 text-green-600 dark:text-green-400' : val === 'No' ? 'bg-red-500/15 text-red-600 dark:text-red-400' : 'bg-th-card-alt text-th-muted'
                                }`}>{String(val)}</span>
                              );
                            })()}
                          </p>
                        </div>
                        <div><span className="text-th-subtle">Comm</span><p className="mt-0.5">{eng.communication ? <Badge color={attitudeBadge(eng.communication)}>{eng.communication}</Badge> : '—'}</p></div>
                        <div><span className="text-th-subtle">Attitude</span><p className="mt-0.5">{eng.attitude ? <Badge color={attitudeBadge(eng.attitude)}>{eng.attitude}</Badge> : '—'}</p></div>
                      </div>
                      {(isAdmin || isContributor) && (
                        <div className="flex gap-2 justify-end" onClick={e => e.stopPropagation()}>
                          {canEdit(eng) && (
                            <button onClick={() => openEdit(eng)} className="text-xs text-th-muted hover:text-th-fg px-2 py-1 rounded hover:bg-th-card-alt">Edit</button>
                          )}
                          {isAdmin && (
                            <button onClick={() => setDeleteTarget(eng)} className="text-xs text-red-500 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 px-2 py-1 rounded hover:bg-red-500/10">Delete</button>
                          )}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-th-muted text-xs">Page {page} of {totalPages} · {total} records</span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" disabled={page === 1 || loading} onClick={() => setPage(p => p - 1)}>
                  <ChevronLeft size={14} />
                </Button>
                <Button variant="secondary" size="sm" disabled={page === totalPages || loading} onClick={() => setPage(p => p + 1)}>
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </div>

      {/* Add / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        title={editing ? `Edit — ${editing.name}` : 'Add Indian Engineer'}
        width="max-w-2xl"
      >
        <div className="space-y-5">

          {/* ── Basic info ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                Name <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <input className="input-base text-sm" placeholder="Full name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                Contact <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <input className="input-base text-sm" placeholder="Phone or email" value={form.contact} onChange={e => setForm(f => ({ ...f, contact: e.target.value }))} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                Total Experience (yrs) <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <input type="number" min="0" className="input-base text-sm" placeholder="e.g. 8" value={form.experienceYears} onChange={e => setForm(f => ({ ...f, experienceYears: e.target.value }))} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                OEM Experience <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <select className="input-base text-sm" value={form.oemExperienceYears} onChange={e => setForm(f => ({ ...f, oemExperienceYears: e.target.value }))}>
                <option value="">Select</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                Rate (₹ / hour) <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <input type="number" min="0" className="input-base text-sm" value={form.rate} onChange={e => setForm(f => ({ ...f, rate: e.target.value }))} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Availability</label>
              <select className="input-base text-sm" value={form.availability} onChange={e => setForm(f => ({ ...f, availability: e.target.value }))}>
                {AVAILABILITY_OPTS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Communication</label>
              <select className="input-base text-sm" value={form.communication} onChange={e => setForm(f => ({ ...f, communication: e.target.value }))}>
                {COMM_OPTS.map(o => <option key={o} value={o}>{o || 'Not set'}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Attitude</label>
              <select className="input-base text-sm" value={form.attitude} onChange={e => setForm(f => ({ ...f, attitude: e.target.value }))}>
                {ATTITUDE_OPTS.map(o => <option key={o} value={o}>{o || 'Not set'}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">LinkedIn Profile</label>
              <input className="input-base text-sm" placeholder="https://linkedin.com/in/username" value={form.linkedin} onChange={e => setForm(f => ({ ...f, linkedin: e.target.value }))} />
            </div>
          </div>

          {/* ── Skills ── */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Skills</label>
                <p className="text-[10px] text-th-subtle mt-0.5">At least one entry with Vendor + Category is required</p>
              </div>
              <button type="button" onClick={addSkill} className="flex items-center gap-1 text-xs text-blue-500 dark:text-blue-400 hover:text-blue-600 dark:hover:text-blue-300 transition-colors">
                <PlusCircle size={13} /> Add Skill
              </button>
            </div>

            {form.skills.map((skill, idx) => (
              <div key={idx} className="bg-th-card-alt border border-th-border rounded-lg p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-th-subtle font-medium uppercase tracking-wider">
                    Skill {idx + 1}{idx === 0 ? ' (Primary)' : ''}
                  </span>
                  {form.skills.length > 1 && (
                    <button type="button" onClick={() => removeSkill(idx)} className="text-th-subtle hover:text-red-500 dark:hover:text-red-400 transition-colors">
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="req text-[10px] text-th-subtle uppercase tracking-wider">Vendor</label>
                    <input className="input-base text-xs" placeholder="e.g. Cisco" value={skill.vendor} onChange={e => updateSkill(idx, 'vendor', e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="req text-[10px] text-th-subtle uppercase tracking-wider">Category (Technology)</label>
                    <input className="input-base text-xs" placeholder="e.g. Routing & Switching" value={skill.category} onChange={e => updateSkill(idx, 'category', e.target.value)} />
                  </div>
                  <div className="col-span-2 flex flex-col gap-1">
                    <label className="text-[10px] text-th-subtle uppercase tracking-wider">Sub Technology</label>
                    <input className="input-base text-xs" placeholder="e.g. Cisco IOS / IOS-XE" value={skill.product} onChange={e => updateSkill(idx, 'product', e.target.value)} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* ── Custom Fields ── */}
          {(() => {
            // predefined keys already added (exclude custom free-text entries)
            const usedKeys  = new Set(form.customFields.filter(cf => cf.type !== 'custom').map(cf => cf.key));
            // predefined options (filter out already-added ones, keep __custom__ always)
            const available = CUSTOM_FIELD_DEFS.filter(d => d.key === '__custom__' || !usedKeys.has(d.key));

            const addField = key => {
              const def = CUSTOM_FIELD_DEFS.find(d => d.key === key);
              if (!def) return;
              if (def.type === 'custom') {
                setForm(f => ({ ...f, customFields: [...f.customFields, { key: '', value: '', type: 'custom' }] }));
              } else {
                const defaultVal = def.type === 'select' ? def.options[0] : '';
                setForm(f => ({ ...f, customFields: [...f.customFields, { key: def.key, value: defaultVal, type: def.type }] }));
              }
            };
            const updateCF    = (idx, value) =>
              setForm(f => ({ ...f, customFields: f.customFields.map((c, i) => i === idx ? { ...c, value } : c) }));
            const updateCFKey = (idx, key) =>
              setForm(f => ({ ...f, customFields: f.customFields.map((c, i) => i === idx ? { ...c, key } : c) }));
            const removeCF = idx =>
              setForm(f => ({ ...f, customFields: f.customFields.filter((_, i) => i !== idx) }));

            return (
              <div className="space-y-2">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Additional Fields</label>
                    <p className="text-[10px] text-th-subtle mt-0.5">Notice Period, Certification, Work Mode, etc.</p>
                  </div>
                  {available.length > 0 && (
                    <select
                      className="input-base text-xs py-1 px-2 cursor-pointer"
                      value=""
                      onChange={e => { if (e.target.value) addField(e.target.value); }}
                    >
                      <option value="">+ Add Field</option>
                      <optgroup label="Availability &amp; Joining">
                        {['Notice Period','Availability Date','Last Working Day','Joining Status','Interview Availability']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Company &amp; Employment">
                        {['Current Company','Employment Type','Years in Company','Client Name','Project Name','Project End Date']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Compensation">
                        {['Current CTC','Expected CTC','Current Rate','Expected Rate']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Skills &amp; Qualifications">
                        {['Certification','Education','Languages Known']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Work Preferences">
                        {['Work Mode','Shift Preference','Current Location','Location Preference','Relocation']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Sourcing &amp; Pipeline">
                        {['Source','Interview Round','Interview Status','Offer Status']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Compliance">
                        {['BGV Status','Visa / Work Permit','Passport']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Demographics">
                        {['Gender','Date of Birth']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Other">
                        <option value="__custom__">+ Custom Field (free text)</option>
                      </optgroup>
                    </select>
                  )}
                </div>

                {/* Added fields */}
                {form.customFields.length === 0 ? (
                  <p className="text-[11px] text-th-subtle italic px-1">No fields added. Select from the dropdown above.</p>
                ) : (
                  <div className="space-y-2">
                    {form.customFields.map((cf, idx) => {
                      const def = CUSTOM_FIELD_DEFS.find(d => d.key === cf.key);
                      return (
                        <div key={idx} className="flex items-center gap-2 bg-th-card-alt border border-th-border rounded-lg px-3 py-2">
                          {/* Label — editable for custom type */}
                          {cf.type === 'custom' ? (
                            <input
                              type="text"
                              className="input-base text-xs w-32 shrink-0"
                              placeholder="Field label"
                              value={cf.key}
                              onChange={e => updateCFKey(idx, e.target.value)}
                            />
                          ) : (
                            <span className="text-xs text-th-muted font-medium w-32 shrink-0 truncate" title={cf.key}>{cf.key}</span>
                          )}

                          {/* Dynamic input */}
                          <div className="flex-1 relative">
                            {cf.type === 'select' ? (
                              <select
                                className="input-base text-xs w-full"
                                value={cf.value}
                                onChange={e => updateCF(idx, e.target.value)}
                              >
                                {def?.options?.map(o => <option key={o} value={o}>{o}</option>)}
                              </select>
                            ) : cf.type === 'date' ? (
                              <input
                                type="date"
                                className="input-base text-xs w-full"
                                value={cf.value}
                                onChange={e => updateCF(idx, e.target.value)}
                              />
                            ) : cf.type === 'number' ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min="0"
                                  className="input-base text-xs flex-1"
                                  placeholder={def?.placeholder ?? ''}
                                  value={cf.value}
                                  onChange={e => updateCF(idx, e.target.value)}
                                />
                                {def?.suffix && (
                                  <span className="text-[10px] text-th-subtle shrink-0">{def.suffix}</span>
                                )}
                              </div>
                            ) : (
                              <input
                                type="text"
                                className="input-base text-xs w-full"
                                placeholder={cf.type === 'custom' ? 'Value' : (def?.placeholder ?? '')}
                                value={cf.value}
                                onChange={e => updateCF(idx, e.target.value)}
                              />
                            )}
                          </div>

                          {/* Remove */}
                          <button
                            type="button"
                            onClick={() => removeCF(idx)}
                            className="text-th-subtle hover:text-red-500 dark:hover:text-red-400 transition-colors shrink-0"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Notes / Remark */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Remark</label>
            <textarea
              rows={2}
              className="input-base text-sm resize-none"
              placeholder="Any additional remarks…"
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            />
          </div>

        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => { setModalOpen(false); setEditing(null); }}>Cancel</Button>
          <Button loading={saving} onClick={handleSave} disabled={!form.name.trim()}>
            {editing ? 'Save Changes' : 'Add Engineer'}
          </Button>
        </div>
      </Modal>

      {/* ── US Engineer Modal ── */}
      <Modal
        open={usModalOpen}
        onClose={() => { setUsModalOpen(false); setUsEditing(null); }}
        title={usEditing ? `Edit — ${usEditing.name}` : 'Add US Engineer'}
        width="max-w-2xl"
      >
        <div className="space-y-5">

          {/* ── Identity ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                Name <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <input
                className="input-base text-sm"
                placeholder="Full name"
                value={usForm.name}
                onChange={e => setUsForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                Contact <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <input
                className="input-base text-sm"
                placeholder="Phone number"
                value={usForm.contact}
                onChange={e => setUsForm(f => ({ ...f, contact: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Email</label>
              <input
                className="input-base text-sm"
                placeholder="email@example.com"
                value={usForm.email}
                onChange={e => setUsForm(f => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">LinkedIn Profile</label>
              <input
                className="input-base text-sm"
                placeholder="https://linkedin.com/in/username"
                value={usForm.linkedin}
                onChange={e => setUsForm(f => ({ ...f, linkedin: e.target.value }))}
              />
            </div>
          </div>

          {/* ── Location ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Location (City, State)</label>
              <input
                className="input-base text-sm"
                placeholder="e.g. Austin, TX"
                value={usForm.location}
                onChange={e => setUsForm(f => ({ ...f, location: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Timezone</label>
              <select
                className="input-base text-sm"
                value={usForm.timezone}
                onChange={e => setUsForm(f => ({ ...f, timezone: e.target.value }))}
              >
                {TIMEZONE_OPTS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>

          {/* ── Work Authorization ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                Visa / Work Authorization <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <select
                className="input-base text-sm"
                value={usForm.visaStatus}
                onChange={e => setUsForm(f => ({ ...f, visaStatus: e.target.value }))}
              >
                {VISA_OPTS.map(o => <option key={o} value={o}>{o || 'Select…'}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Availability</label>
              <select
                className="input-base text-sm"
                value={usForm.availability}
                onChange={e => setUsForm(f => ({ ...f, availability: e.target.value }))}
              >
                {US_AVAILABILITY_OPTS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>

          {/* ── Rate & Experience ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                Rate ($ / hour) <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <input
                type="number"
                min="0"
                className="input-base text-sm"
                placeholder="e.g. 85"
                value={usForm.rate}
                onChange={e => setUsForm(f => ({ ...f, rate: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Rate Type</label>
              <select
                className="input-base text-sm"
                value={usForm.rateType}
                onChange={e => setUsForm(f => ({ ...f, rateType: e.target.value }))}
              >
                {RATE_TYPE_OPTS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                Total Experience (yrs) <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <input
                type="number"
                min="0"
                className="input-base text-sm"
                placeholder="e.g. 8"
                value={usForm.experienceYears}
                onChange={e => setUsForm(f => ({ ...f, experienceYears: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                OEM Experience <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <select
                className="input-base text-sm"
                value={usForm.oemExperience}
                onChange={e => setUsForm(f => ({ ...f, oemExperience: e.target.value }))}
              >
                {US_OEM_OPTS.map(o => <option key={o} value={o}>{o || 'Select…'}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Communication</label>
              <select
                className="input-base text-sm"
                value={usForm.communication}
                onChange={e => setUsForm(f => ({ ...f, communication: e.target.value }))}
              >
                {COMM_OPTS.map(o => <option key={o} value={o}>{o || 'Not set'}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Attitude</label>
              <select
                className="input-base text-sm"
                value={usForm.attitude}
                onChange={e => setUsForm(f => ({ ...f, attitude: e.target.value }))}
              >
                {ATTITUDE_OPTS.map(o => <option key={o} value={o}>{o || 'Not set'}</option>)}
              </select>
            </div>
          </div>

          {/* ── Skills ── */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Skills</label>
                <p className="text-[10px] text-th-subtle mt-0.5">At least one entry with Vendor + Category is required</p>
              </div>
              <button
                type="button"
                onClick={addUsSkill}
                className="flex items-center gap-1 text-xs text-blue-500 dark:text-blue-400 hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
              >
                <PlusCircle size={13} /> Add Skill
              </button>
            </div>
            {usForm.skills.map((skill, idx) => (
              <div key={idx} className="bg-th-card-alt border border-th-border rounded-lg p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-th-subtle font-medium uppercase tracking-wider">
                    Skill {idx + 1}{idx === 0 ? ' (Primary)' : ''}
                  </span>
                  {usForm.skills.length > 1 && (
                    <button type="button" onClick={() => removeUsSkill(idx)} className="text-th-subtle hover:text-red-500 dark:hover:text-red-400 transition-colors">
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-th-subtle uppercase tracking-wider">Vendor</label>
                    <input className="input-base text-xs" placeholder="e.g. Cisco" value={skill.vendor} onChange={e => updateUsSkill(idx, 'vendor', e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-th-subtle uppercase tracking-wider">Category (Technology)</label>
                    <input className="input-base text-xs" placeholder="e.g. Routing & Switching" value={skill.category} onChange={e => updateUsSkill(idx, 'category', e.target.value)} />
                  </div>
                  <div className="col-span-2 flex flex-col gap-1">
                    <label className="text-[10px] text-th-subtle uppercase tracking-wider">Sub Technology</label>
                    <input className="input-base text-xs" placeholder="e.g. Cisco IOS / IOS-XE" value={skill.product} onChange={e => updateUsSkill(idx, 'product', e.target.value)} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* ── Custom Fields ── */}
          {(() => {
            const usedKeys  = new Set(usForm.customFields.filter(cf => cf.type !== 'custom').map(cf => cf.key));
            const available = CUSTOM_FIELD_DEFS.filter(d => d.key === '__custom__' || !usedKeys.has(d.key));

            const addField = key => {
              const def = CUSTOM_FIELD_DEFS.find(d => d.key === key);
              if (!def) return;
              if (def.type === 'custom') {
                setUsForm(f => ({ ...f, customFields: [...f.customFields, { key: '', value: '', type: 'custom' }] }));
              } else {
                const defaultVal = def.type === 'select' ? def.options[0] : '';
                setUsForm(f => ({ ...f, customFields: [...f.customFields, { key: def.key, value: defaultVal, type: def.type }] }));
              }
            };
            const updateCF    = (idx, value) =>
              setUsForm(f => ({ ...f, customFields: f.customFields.map((c, i) => i === idx ? { ...c, value } : c) }));
            const updateCFKey = (idx, key) =>
              setUsForm(f => ({ ...f, customFields: f.customFields.map((c, i) => i === idx ? { ...c, key } : c) }));
            const removeCF = idx =>
              setUsForm(f => ({ ...f, customFields: f.customFields.filter((_, i) => i !== idx) }));

            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Additional Fields</label>
                    <p className="text-[10px] text-th-subtle mt-0.5">Notice Period, Certification, Work Mode, etc.</p>
                  </div>
                  {available.length > 0 && (
                    <select
                      className="input-base text-xs py-1 px-2 cursor-pointer"
                      value=""
                      onChange={e => { if (e.target.value) addField(e.target.value); }}
                    >
                      <option value="">+ Add Field</option>
                      <optgroup label="Availability &amp; Joining">
                        {['Notice Period','Availability Date','Last Working Day','Joining Status','Interview Availability']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Company &amp; Employment">
                        {['Current Company','Employment Type','Years in Company','Client Name','Project Name','Project End Date']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Compensation">
                        {['Current CTC','Expected CTC','Current Rate','Expected Rate']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Skills &amp; Qualifications">
                        {['Certification','Education','Languages Known']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Work Preferences">
                        {['Work Mode','Shift Preference','Current Location','Location Preference','Relocation']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Sourcing &amp; Pipeline">
                        {['Source','Interview Round','Interview Status','Offer Status']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Compliance">
                        {['BGV Status','Visa / Work Permit','Passport']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Demographics">
                        {['Gender','Date of Birth']
                          .filter(k => !usedKeys.has(k))
                          .map(k => <option key={k} value={k}>{k}</option>)}
                      </optgroup>
                      <optgroup label="Other">
                        <option value="__custom__">+ Custom Field (free text)</option>
                      </optgroup>
                    </select>
                  )}
                </div>

                {usForm.customFields.length === 0 ? (
                  <p className="text-[11px] text-th-subtle italic px-1">No fields added. Select from the dropdown above.</p>
                ) : (
                  <div className="space-y-2">
                    {usForm.customFields.map((cf, idx) => {
                      const def = CUSTOM_FIELD_DEFS.find(d => d.key === cf.key);
                      return (
                        <div key={idx} className="flex items-center gap-2 bg-th-card-alt border border-th-border rounded-lg px-3 py-2">
                          {cf.type === 'custom' ? (
                            <input
                              type="text"
                              className="input-base text-xs w-32 shrink-0"
                              placeholder="Field label"
                              value={cf.key}
                              onChange={e => updateCFKey(idx, e.target.value)}
                            />
                          ) : (
                            <span className="text-xs text-th-muted font-medium w-32 shrink-0 truncate" title={cf.key}>{cf.key}</span>
                          )}
                          <div className="flex-1 relative">
                            {cf.type === 'select' ? (
                              <select className="input-base text-xs w-full" value={cf.value} onChange={e => updateCF(idx, e.target.value)}>
                                {def?.options?.map(o => <option key={o} value={o}>{o}</option>)}
                              </select>
                            ) : cf.type === 'date' ? (
                              <input type="date" className="input-base text-xs w-full" value={cf.value} onChange={e => updateCF(idx, e.target.value)} />
                            ) : cf.type === 'number' ? (
                              <div className="flex items-center gap-1">
                                <input type="number" min="0" className="input-base text-xs flex-1" placeholder={def?.placeholder ?? ''} value={cf.value} onChange={e => updateCF(idx, e.target.value)} />
                                {def?.suffix && <span className="text-[10px] text-th-subtle shrink-0">{def.suffix}</span>}
                              </div>
                            ) : (
                              <input type="text" className="input-base text-xs w-full" placeholder={cf.type === 'custom' ? 'Value' : (def?.placeholder ?? '')} value={cf.value} onChange={e => updateCF(idx, e.target.value)} />
                            )}
                          </div>
                          <button type="button" onClick={() => removeCF(idx)} className="text-th-subtle hover:text-red-500 dark:hover:text-red-400 transition-colors shrink-0">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* ── Remark ── */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Remark</label>
            <textarea
              rows={2}
              className="input-base text-sm resize-none"
              placeholder="Any additional remarks…"
              value={usForm.notes}
              onChange={e => setUsForm(f => ({ ...f, notes: e.target.value }))}
            />
          </div>

        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => { setUsModalOpen(false); setUsEditing(null); }}>Cancel</Button>
          <Button loading={usSaving} onClick={handleSaveUS} disabled={!usForm.name.trim()}>
            {usEditing ? 'Save Changes' : 'Add US Engineer'}
          </Button>
        </div>
      </Modal>

      {/* Detail view */}
      <EngineerDetailModal
        engineer={viewTarget}
        open={!!viewTarget}
        onClose={() => setViewTarget(null)}
        onEdit={openEdit}
        isAdmin={isAdmin}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete ${deleteTarget?.name}?`}
        description="This action cannot be undone."
      />
    </div>
  );
}
