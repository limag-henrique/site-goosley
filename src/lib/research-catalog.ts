import { PortalError, type PortalDataset, type Recording } from './research-portal';

export interface Top10Evidence {
  country_code:string;
  year:number;
  annualChartRank:number;
  streams:number;
  chartDays:number;
  peakRank:number;
}

export interface ResearchCandidate {
  recordingId:string;
  title:string;
  artist:string;
  market:string;
  year:number;
  annualChartRank:number;
  streams:number;
  chartDays:number;
  peakRank:number;
  explicitness:number;
  requestedProfile:string;
  allZero:boolean;
  centralDimensions:number;
  maxIntensity:number;
  supplement:boolean;
  top10Evidence:Top10Evidence[];
}

export interface ResearchAdditions {
  version:string;
  baseCorpusSha256:string;
  historicalCampaignFingerprint:string;
  recordings:Recording[];
  candidates:ResearchCandidate[];
  protectedRecordingIds:string[];
  eventsBackupSha256:string;
  sources:{path:string;sha256:string}[];
  selectionRule:{
    period:{from:string;through:string;partialYear:number};
    ranking:string;
    dimension:string;
    maximum:number;
    mild:number[];
    maximumPerReviewer:number;
    mildPerReviewer:number;
    requiresSharedMaximumRecordings:boolean;
  };
}

export interface HistoricalCampaign {
  fingerprint:string;
  recordingIds:string[];
}

export type ResearchCatalog = PortalDataset & {historicalCampaigns:HistoricalCampaign[]};

/** Hashes bind the inputs during the build. Runtime composition only appends references. */
export function composeResearchDataset(base:PortalDataset,additions:ResearchAdditions):ResearchCatalog{
  if(additions.version!=='research-top10-additions-v1'||!/^[a-f0-9]{64}$/.test(additions.historicalCampaignFingerprint))throw new PortalError('Metadados da expansão musical inválidos.',503);
  const ids=new Set(base.recordings.map(recording=>recording.id));
  if(ids.size!==base.recordings.length)throw new PortalError('O catálogo original contém IDs repetidos.',503);
  for(const recording of additions.recordings){
    if(ids.has(recording.id))throw new PortalError('A expansão não pode substituir referências nem usar IDs repetidos.',503);
    ids.add(recording.id);
  }
  return {
    ...base,
    recordings:[...base.recordings,...additions.recordings],
    historicalCampaigns:[{fingerprint:additions.historicalCampaignFingerprint,recordingIds:base.recordings.map(recording=>recording.id)}],
  };
}
