import { ExternalLink, Clock, IndianRupee, DollarSign, MessageSquare, Heart, Linkedin, Layers, Phone, Briefcase, Globe, MapPin, ShieldCheck } from 'lucide-react';
import Modal from '../ui/Modal';
import Badge from '../ui/Badge';

const badgeColor = v => ({ Excellent: 'green', Good: 'blue', Average: 'yellow', Poor: 'red' }[v] ?? 'slate');

const AVAILABILITY_COLOR = {
  'Available':         'green',
  'On Project':        'blue',
  'In Notice Period':  'yellow',
  'On Bench':          'slate',
  'On Leave':          'yellow',
  'Resigned':          'red',
  'Other':             'slate',
};

function DetailRow({ label, value, children }) {
  if (!children && (value == null || value === '' || (Array.isArray(value) && value.length === 0))) return null;
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[10px] font-medium text-th-subtle uppercase tracking-wider">{label}</span>
      {children ?? <span className="text-sm text-th-fg2">{value}</span>}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="space-y-3">
      <h3 className="text-[11px] font-semibold text-th-subtle uppercase tracking-widest border-b border-th-border pb-1.5">
        {title}
      </h3>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3">
        {children}
      </div>
    </div>
  );
}

function SkillCard({ skill, index }) {
  return (
    <div className="col-span-2 rounded-lg border border-th-border bg-th-card-alt p-3 space-y-1.5">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-semibold text-th-fg">{skill.vendor}</span>
        {skill.category && (
          <>
            <span className="text-th-subtle text-xs">·</span>
            <span className="text-xs text-th-muted">{skill.category}</span>
          </>
        )}
        {index === 0 && (
          <span className="ml-auto text-[10px] bg-blue-500/20 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded-full font-medium">
            Primary
          </span>
        )}
      </div>
      {skill.product && (
        <p className="text-xs text-th-subtle">{skill.product}</p>
      )}
    </div>
  );
}

export default function EngineerDetailModal({ engineer, open, onClose, onEdit, isAdmin }) {
  if (!engineer) return null;

  const fmt = d => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const skills = engineer.skills ?? [];

  return (
    <Modal open={open} onClose={onClose} title={engineer.name} width="max-w-2xl">
      <div className="space-y-6">

        {/* Top status row */}
        <div className="flex flex-wrap items-center gap-2">
          {engineer.engineerType === 'US' && (
            <span className="text-[10px] font-semibold bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
              US Engineer
            </span>
          )}
          {engineer.availability && (
            <Badge color={AVAILABILITY_COLOR[engineer.availability] ?? 'slate'}>
              {engineer.availability}
            </Badge>
          )}
          {engineer.attitude && (
            <div className="flex items-center gap-1.5">
              <Heart size={12} className="text-th-subtle" />
              <span className="text-xs text-th-subtle">Attitude</span>
              <Badge color={badgeColor(engineer.attitude)}>{engineer.attitude}</Badge>
            </div>
          )}
          {engineer.communication && (
            <div className="flex items-center gap-1.5">
              <MessageSquare size={12} className="text-th-subtle" />
              <span className="text-xs text-th-subtle">Comm</span>
              <Badge color={badgeColor(engineer.communication)}>{engineer.communication}</Badge>
            </div>
          )}
        </div>

        {/* Core Info */}
        <Section title="Core Information">
          {engineer.contact && (
            <DetailRow label="Contact">
              <div className="flex items-center gap-1.5">
                <Phone size={12} className="text-th-subtle" />
                <span className="text-sm text-th-fg2">{engineer.contact}</span>
              </div>
            </DetailRow>
          )}
          <DetailRow label="Total Experience">
            <div className="flex items-center gap-1.5">
              <Clock size={12} className="text-th-subtle" />
              <span className="text-sm text-th-fg2">
                {engineer.experienceYears != null
                  ? `${engineer.experienceYears} yr${engineer.experienceYears !== 1 ? 's' : ''}`
                  : '—'}
              </span>
            </div>
          </DetailRow>
          {(engineer.oemExperienceYears != null || engineer.oemExperience != null) && (
            <DetailRow label="OEM Experience">
              <div className="flex items-center gap-1.5">
                <Briefcase size={12} className="text-th-subtle" />
                <span className="text-sm text-th-fg2">
                  {engineer.oemExperienceYears ?? engineer.oemExperience}
                </span>
              </div>
            </DetailRow>
          )}
          <DetailRow label="Rate / hour">
            <div className="flex items-center gap-1.5">
              {engineer.engineerType === 'US'
                ? <DollarSign size={12} className="text-th-subtle" />
                : <IndianRupee size={12} className="text-th-subtle" />}
              <span className="text-sm text-th-fg2">
                {engineer.rate
                  ? `${engineer.engineerType === 'US' ? '$' : '₹'}${engineer.rate.toLocaleString()}${engineer.rateType ? ` (${engineer.rateType})` : ''}`
                  : '—'}
              </span>
            </div>
          </DetailRow>
          {engineer.linkedin && (
            <DetailRow label="LinkedIn">
              <a
                href={engineer.linkedin.startsWith('http') ? engineer.linkedin : `https://${engineer.linkedin}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-500 dark:text-blue-400 hover:underline flex items-center gap-1 truncate"
              >
                <Linkedin size={12} className="flex-shrink-0" />
                {engineer.linkedin}
                <ExternalLink size={10} className="flex-shrink-0" />
              </a>
            </DetailRow>
          )}
        </Section>

        {/* US-specific info */}
        {engineer.engineerType === 'US' && (engineer.visaStatus || engineer.location || engineer.timezone || engineer.email) && (
          <Section title="Work Authorization & Location">
            {engineer.visaStatus && (
              <DetailRow label="Visa / Work Auth">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck size={12} className="text-th-subtle" />
                  <span className="text-sm text-th-fg2">{engineer.visaStatus}</span>
                </div>
              </DetailRow>
            )}
            {engineer.location && (
              <DetailRow label="Location">
                <div className="flex items-center gap-1.5">
                  <MapPin size={12} className="text-th-subtle" />
                  <span className="text-sm text-th-fg2">{engineer.location}</span>
                </div>
              </DetailRow>
            )}
            {engineer.timezone && (
              <DetailRow label="Timezone">
                <div className="flex items-center gap-1.5">
                  <Globe size={12} className="text-th-subtle" />
                  <span className="text-sm text-th-fg2">{engineer.timezone}</span>
                </div>
              </DetailRow>
            )}
            {engineer.email && (
              <DetailRow label="Email" value={engineer.email} />
            )}
          </Section>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-[11px] font-semibold text-th-subtle uppercase tracking-widest border-b border-th-border pb-1.5 flex items-center gap-2">
              <Layers size={11} />
              Skills
              <span className="bg-th-card-alt text-th-muted text-[10px] px-1.5 py-0.5 rounded-full">{skills.length}</span>
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {skills.map((skill, i) => (
                <SkillCard key={i} skill={skill} index={i} />
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {engineer.notes && (
          <Section title="Notes">
            <div className="col-span-2">
              <p className="text-sm text-th-fg2 whitespace-pre-wrap">{engineer.notes}</p>
            </div>
          </Section>
        )}

        {/* Custom Fields */}
        {engineer.customFields?.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-[11px] font-semibold text-th-subtle uppercase tracking-widest border-b border-th-border pb-1.5">
              Additional Info
            </h3>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              {engineer.customFields.map((cf, i) => (
                <DetailRow key={i} label={cf.key} value={cf.value} />
              ))}
            </div>
          </div>
        )}

        {/* Record Info */}
        <Section title="Record Info">
          <DetailRow label="Added on" value={fmt(engineer.createdAt)} />
          <DetailRow label="Last updated" value={fmt(engineer.updatedAt)} />
          {engineer.sourceSheet && <DetailRow label="Source sheet" value={engineer.sourceSheet} />}
        </Section>

        {/* Footer actions */}
        {isAdmin && (
          <div className="flex justify-end pt-2 border-t border-th-border">
            <button
              onClick={() => { onClose(); onEdit(engineer); }}
              className="text-sm text-blue-500 dark:text-blue-400 hover:text-blue-600 dark:hover:text-blue-300 px-4 py-1.5 rounded-lg hover:bg-blue-500/10 transition-colors"
            >
              Edit Engineer
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
