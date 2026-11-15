import base from '../data/research-portal.json';
import additions from '../data/research-additions.json';
import { composeResearchDataset, type ResearchAdditions } from '../lib/research-catalog';
import type { PortalDataset } from '../lib/research-portal';

// Server and Worker only. The original catalog remains frozen on disk.
export const researchDataset=composeResearchDataset(base as unknown as PortalDataset,additions as ResearchAdditions);
