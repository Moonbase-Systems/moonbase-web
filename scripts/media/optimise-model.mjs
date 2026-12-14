import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

/**
 * Compresses a raw GLB from the Commander repository: meshopt geometry, WebP textures.
 *
 * The page finds parts by node name, reads `module`, `layer` and `step` from node extras and switches materials by
 * name. So nothing here may join nodes, drop empty ones or merge materials that only differ in name.
 */
export async function optimiseModel(source) {
  await MeshoptEncoder.ready;

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  const document = await io.readBinary(source);

  await document.transform(
    dedup({ keepUniqueNames: true }),
    weld(),
    prune({ keepLeaves: true, keepExtras: true }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 85, effort: 100 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );

  return Buffer.from(await io.writeBinary(document));
}
