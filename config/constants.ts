// Computed constants
const IS_DEV = process.env.ENVIRONMENT === 'development';

// Core layer: a sibling checkout in development, the public repository otherwise
const CORE_LAYER_REPO = 'github:Moonbase-Systems/moonbase-core';
const CORE_LAYER_DEV_PATH = process.env.CORE_LAYER_PATH ?? '../moonbase-core';
const CORE_LAYER_PATH = IS_DEV ? CORE_LAYER_DEV_PATH : CORE_LAYER_REPO;

// Prerendered pages carry this address in their canonical and hreflang links
const SITE_BASE_URL = process.env.PUBLIC_SITE_BASE_URL || 'https://moonbasestudio.pl';

export { CORE_LAYER_PATH, IS_DEV, SITE_BASE_URL };
