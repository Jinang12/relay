import { Badge } from '@/components/ui/Badge';

interface SwatchItem {
  name: string;
  tokenClass: string;
  lightHex: string;
  darkHex: string;
  note: string;
}

const SWATCHES: SwatchItem[] = [
  {
    name: 'Canvas',
    tokenClass: 'bg-canvas',
    lightHex: '#F6F7F7',
    darkHex: '#0D0F11',
    note: 'Shell & rail',
  },
  {
    name: 'Surface',
    tokenClass: 'bg-surface',
    lightHex: '#FFFFFF',
    darkHex: '#15181B',
    note: 'Panes & cards',
  },
  {
    name: 'Ink',
    tokenClass: 'bg-ink',
    lightHex: '#111416',
    darkHex: '#ECEEF0',
    note: 'Primary text',
  },
  {
    name: 'Muted',
    tokenClass: 'bg-muted',
    lightHex: '#636B73',
    darkHex: '#9199A1',
    note: 'Metadata',
  },
  {
    name: 'Line',
    tokenClass: 'bg-line',
    lightHex: '#E3E6E8',
    darkHex: '#25292E',
    note: '1px hairlines',
  },
  {
    name: 'Accent',
    tokenClass: 'bg-accent',
    lightHex: '#2B4BF2',
    darkHex: '#7389FF',
    note: 'Actions / own / unread',
  },
];

const TYPE_SCALE = [
  { size: '28px', leading: '34px', weight: 'font-semibold', sample: 'End-to-end encrypted relay' },
  { size: '22px', leading: '28px', weight: 'font-semibold', sample: 'Security verification' },
  {
    size: '17px',
    leading: '24px',
    weight: 'font-semibold',
    sample: 'Thread header & dialog title',
  },
  {
    size: '15px',
    leading: '22px',
    weight: 'font-normal',
    sample: 'Default message body copy and input text.',
  },
  {
    size: '13px',
    leading: '18px',
    weight: 'font-medium',
    sample: 'Secondary label and helper description',
  },
  {
    size: '12px',
    leading: '16px',
    weight: 'font-normal',
    sample: '18:42:09 UTC · F4A9 88C1 02E7 9D3B',
    mono: true,
  },
];

export function TokensSection() {
  return (
    <section className="flex flex-col gap-6 rounded-[6px] border border-line bg-surface p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <h2 className="text-[17px] leading-[24px] font-semibold text-ink">Tokens & Typography</h2>
          <p className="text-[13px] leading-[18px] text-muted">
            4px spacing grid, 6px controls, 14px bubbles, Instrument Sans + JetBrains Mono.
          </p>
        </div>
        <Badge mono>WCAG AA</Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {SWATCHES.map((swatch) => (
          <div
            key={swatch.name}
            className="flex flex-col gap-2 rounded-[6px] border border-line bg-canvas p-2.5"
          >
            <div className={`h-10 w-full rounded-[4px] border border-line ${swatch.tokenClass}`} />
            <div className="flex flex-col">
              <span className="text-[13px] leading-[18px] font-semibold text-ink">
                {swatch.name}
              </span>
              <span className="font-mono text-[12px] leading-[16px] text-muted tabular-nums">
                {swatch.lightHex} / {swatch.darkHex}
              </span>
              <span className="text-[12px] leading-[16px] text-muted">{swatch.note}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col divide-y divide-line rounded-[6px] border border-line bg-canvas">
        {TYPE_SCALE.map((row) => (
          <div
            key={row.size}
            className="flex flex-col gap-1 px-3 py-2.5 sm:flex-row sm:items-baseline sm:gap-4"
          >
            <span className="w-24 shrink-0 font-mono text-[12px] leading-[16px] text-muted tabular-nums">
              {row.size}/{row.leading}
            </span>
            <span
              style={{ fontSize: row.size, lineHeight: row.leading }}
              className={`${row.weight} ${row.mono ? 'font-mono tabular-nums text-muted' : 'text-ink'} min-w-0 break-words`}
            >
              {row.sample}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
