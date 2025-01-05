import { createClient } from '@sanity/client';

export const client = createClient({
  projectId: 'i0jh4hzg',
  dataset: 'production',
  useCdn: true, // set to `false` to bypass the edge cache
  apiVersion: '2024-12-23', // use current date (YYYY-MM-DD) to target the latest API version
  token:
    'skbMC6DTBlPdZ6pa7vf7x26FU0qDqCaxaIl8xACBHhdT1ueqcmGs1ip9kAbspgAWPmXW6JP9jvHIL4Sj9z7ASjuPjbCaEDcDNfzbdmhklS550WvFfdMvnwKBPzr0fX2qUt0VkpaUTfkHgSoDqNilAbFKM4rCdFo0Ps4yGIO70Z9oUTbKSaAH', // Needed for certain operations like updating content or accessing previewDrafts perspective
});

export async function getSchoolLicence(licence: string) {
  const school = await client.fetch(
    `*[_type == "schools" && licenceKey == "${licence}"][0]`,
  );
  return school;
}
