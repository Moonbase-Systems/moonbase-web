/** The stops of the rail, in the order of the page. The start has no id: it is the top of the page. */
export const RAIL_STOPS = [
  { name: 'start', id: '' },
  { name: 'reasons', id: 'dlaczego' },
  { name: 'system', id: 'system' },
  { name: 'studio', id: 'studio', isMain: true },
  { name: 'virtualStudio', id: 'wirtualne-studio' },
  { name: 'director', id: 'realizator' },
  { name: 'sound', id: 'dzwiek' },
  { name: 'bridge', id: 'bridge', isMain: true },
  { name: 'outage', id: 'awarie' },
  { name: 'download', id: 'download' },
  { name: 'commander', id: 'commander', isMain: true },
  { name: 'comparison', id: 'porownanie' },
  { name: 'questions', id: 'pytania' },
  { name: 'finale', id: 'baza' },
] as const satisfies readonly { name: string; id: string; isMain?: boolean }[];
