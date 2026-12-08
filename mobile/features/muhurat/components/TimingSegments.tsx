// The two Sacred Timing segments: Calendar (default; with the person's own day marks and plans) and Plan.
import React from 'react';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';

export type TimingSegment = 'calendar' | 'plan';

const SEGMENTS: { key: TimingSegment; label: string }[] = [
  { key: 'calendar', label: 'Calendar' },
  { key: 'plan', label: 'Plan' },
];

export function TimingSegments({ value, onChange }: { value: TimingSegment; onChange: (s: TimingSegment) => void }) {
  return <SegmentedTabs tabs={SEGMENTS} value={value} onChange={onChange} testIDPrefix="timing-segment" />;
}
