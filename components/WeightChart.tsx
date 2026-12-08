import { IconButton, Txt } from '@/components/ui/kit';
import { UI } from '@/constants/theme';
import { assistColor, fmtShort, fmtVal, toUnit, type Unit } from '@/lib/stats';
import { useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Circle, G, Line, Polyline, Text as SvgText } from 'react-native-svg';

const PAD = { l: 40, r: 16, t: 24, b: 28 };
const DAY = 864e5;
const ZOOMS = [7, 14, 30, 90, 180, 365, Infinity]; // window length in days; Infinity = all data
const zoomLabel = (d: number) => (d === Infinity ? 'Tutto' : d < 30 ? `${d} giorni` : d < 365 ? `${d / 30} ${d === 30 ? 'mese' : 'mesi'}` : '1 anno');

/** Line chart with time-scaled x axis. Zoomable: shows the last N days before the latest entry (pinch or −/+ to change N, arrows to go back in time). */
// focus: dot to select from outside (a new object each time, so tapping the same one again re-selects it)
export function WeightChart({ points: all, color, unit, height: H = 240, zoomable = true, focus }: { points: { kg: number; date: string; assist?: number }[]; color: string; unit: Unit; height?: number; zoomable?: boolean; focus?: { date: string } }) {
  const [w, setW] = useState(0);
  const [zi, setZi] = useState(2); // index in ZOOMS, default 30 days
  const [back, setBack] = useState(0); // windows back from the latest entry
  const [sel, setSel] = useState<string | null>(null); // date of the tapped dot
  const times = all.map(p => new Date(p.date).getTime());
  const first = Math.min(...times);
  const last = Math.max(...times);
  const span = zoomable ? ZOOMS[zi] * DAY : Infinity;
  const maxBack = span === Infinity ? 0 : Math.floor((last - first) / span);
  const off = Math.min(back, maxBack); // clamp if data shrank or zoom changed
  const end = span === Infinity ? last : last - off * span;
  const start = span === Infinity ? first : end - span;
  const points = all.filter((_, i) => times[i] >= start && times[i] <= end);
  const ts = points.map(p => new Date(p.date).getTime());
  const kgs = points.map(p => toUnit(p.kg, unit)); // shown unit (lbs if chosen) for axis, dots and labels; fmtVal converts p.kg itself
  const min = Math.min(...kgs);
  const max = Math.max(...kgs);
  const pad = (max - min) * 0.15 || 5;
  const lo = Math.max(0, Math.floor(min - pad));
  const hi = Math.ceil(max + pad);
  const ticks = [0, 1, 2, 3, 4].map(i => lo + ((hi - lo) * i) / 4);
  const iw = w - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x = (t: number) => PAD.l + (end === start ? iw / 2 : ((t - start) / (end - start)) * iw);
  const y = (kg: number) => PAD.t + ih - ((kg - lo) / (hi - lo)) * ih;
  const dateTicks = end === start ? [end] : [0, 1, 2, 3].map(i => start + ((end - start) * i) / 3);
  const showValues = points.length <= 8;
  const best = kgs.lastIndexOf(max);
  const zoom = (d: number) => { setZi(z => Math.min(ZOOMS.length - 1, Math.max(0, z + d))); setBack(0); setSel(null); };
  // new focus: select it and move the window back until it holds that dot (state adjusted during render, no effect)
  const [seen, setSeen] = useState(focus);
  if (focus !== seen) {
    setSeen(focus);
    if (focus) {
      setBack(span === Infinity ? 0 : Math.floor((last - new Date(focus.date).getTime()) / span));
      setSel(focus.date);
    }
  }
  const pinch = Gesture.Pinch().runOnJS(true).onEnd(e => { if (e.scale > 1.15) zoom(-1); else if (e.scale < 0.85) zoom(1); });

  if (all.length === 0) return null;

  const chart = (
    <View
      onLayout={e => setW(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={`Grafico: ${points.map(p => `${fmtShort(p.date)} ${fmtVal(p.kg, unit)}`).join(', ')}`}
    >
      {w > 0 && points.length > 0 ? (
        <Svg width={w} height={H}>
          {ticks.map(t => (
            <G key={t}>
              <Line x1={PAD.l} x2={w - PAD.r} y1={y(t)} y2={y(t)} stroke={UI.border} strokeWidth={1} strokeDasharray="4 4" />
              <SvgText x={PAD.l - 8} y={y(t) + 4} fontSize={11} fill={UI.muted} textAnchor="end">{String(Math.round(t * 10) / 10)}</SvgText>
            </G>
          ))}
          {dateTicks.map((t, i) => (
            <SvgText key={`d${i}`} x={x(t)} y={H - 8} fontSize={11} fill={UI.muted} textAnchor={dateTicks.length === 1 ? 'middle' : i === 0 ? 'start' : i === dateTicks.length - 1 ? 'end' : 'middle'}>{fmtShort(new Date(t).toISOString())}</SvgText>
          ))}
          <Polyline points={points.map((_, i) => `${x(ts[i])},${y(kgs[i])}`).join(' ')} fill="none" stroke={UI.text} strokeWidth={2.5} strokeLinejoin="round" />
          {/* steps where band assistance changed, colored by how much (see assistColor) */}
          {points.map((p, i) => {
            const c = i > 0 ? assistColor((p.assist ?? 0) - (points[i - 1].assist ?? 0)) : undefined;
            return c ? <Line key={`a${i}`} x1={x(ts[i - 1])} y1={y(kgs[i - 1])} x2={x(ts[i])} y2={y(kgs[i])} stroke={c} strokeWidth={4} strokeLinecap="round" /> : null;
          })}
          {points.map((p, i) => (
            <G key={`p${i}`}>
              {p.date === sel ? <Circle cx={x(ts[i])} cy={y(kgs[i])} r={12} fill={`${color}55`} stroke={color} strokeWidth={2} /> : null}
              <Circle cx={x(ts[i])} cy={y(kgs[i])} r={i === best ? 7 : points.length > 40 ? 3 : 5} fill={(i > 0 && assistColor((p.assist ?? 0) - (points[i - 1].assist ?? 0))) || color} stroke={UI.text} strokeWidth={2} />
              {/* bigger transparent hit area: the dot alone is too small to tap */}
              <Circle cx={x(ts[i])} cy={y(kgs[i])} r={16} fill="transparent" onPress={() => setSel(sel === p.date ? null : p.date)} />
              {p.date === sel ? (
                <SvgText x={Math.min(Math.max(x(ts[i]), PAD.l + 40), w - PAD.r - 40)} y={y(kgs[i]) - 12} fontSize={12} fontWeight="700" fill={UI.text} textAnchor="middle">{`${fmtVal(p.kg, unit)} · ${fmtShort(p.date)}`}</SvgText>
              ) : sel === null && (showValues || i === best || i === points.length - 1) ? (
                <SvgText x={Math.min(Math.max(x(ts[i]), PAD.l + 12), w - PAD.r - 12)} y={y(kgs[i]) - 12} fontSize={11} fontWeight="700" fill={UI.text} textAnchor="middle">{String(kgs[i])}</SvgText>
              ) : null}
            </G>
          ))}
        </Svg>
      ) : (
        <View style={{ height: H, alignItems: 'center', justifyContent: 'center' }}>
          {w > 0 ? <Txt v="label">Nessun dato in questo periodo</Txt> : null}
        </View>
      )}
    </View>
  );

  if (!zoomable) return chart;

  const range = `${fmtShort(new Date(start).toISOString())} – ${fmtShort(new Date(end).toISOString())}`;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="chevron-back" label="Periodo precedente" onPress={off < maxBack ? () => { setBack(off + 1); setSel(null); } : undefined} />
        <View style={{ alignItems: 'center' }}>
          <Txt v="label">{zoomLabel(ZOOMS[zi])}</Txt>
          <Txt v="label" color={UI.muted}>{range}</Txt>
        </View>
        <IconButton icon="chevron-forward" label="Periodo successivo" onPress={off > 0 ? () => { setBack(off - 1); setSel(null); } : undefined} />
      </View>
      <GestureDetector gesture={pinch}>{chart}</GestureDetector>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
        <IconButton icon="remove" label="Mostra più giorni" onPress={zi < ZOOMS.length - 1 ? () => zoom(1) : undefined} />
        <IconButton icon="add" label="Mostra meno giorni" onPress={zi > 0 ? () => zoom(-1) : undefined} />
      </View>
    </View>
  );
}
