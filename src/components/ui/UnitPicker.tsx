import { SelectField, type SelectGroup } from '@/components/ui/SelectField';
import { countUnits, volumeUnits, weightUnits, type Unit } from '@/constants/units';

const toOptions = (units: readonly Unit[]) => units.map((unit) => ({ value: unit, label: unit }));

const GROUPS: SelectGroup<Unit>[] = [
  { title: 'Težina', options: toOptions(weightUnits) },
  { title: 'Zapremina', options: toOptions(volumeUnits) },
  { title: 'Komadi i mere', options: toOptions(countUnits) },
];

export function UnitPicker({ value, onChange }: { value: Unit; onChange: (unit: Unit) => void }) {
  return <SelectField label="Jedinica" value={value} onChange={onChange} groups={GROUPS} />;
}
