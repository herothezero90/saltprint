import {defineField, defineType} from 'sanity'

export const priceList = defineType({
  name: 'priceList',
  title: 'Price list (cjenik)',
  type: 'document',
  fields: [
    defineField({
      name: 'file',
      title: 'CSV file',
      description:
        'Upload the price list saved as "CSV UTF-8" with semicolons. The newest one becomes saltprint.eu/cjenik/aktualni.csv and older ones stay listed on saltprint.eu/cjenik.',
      type: 'file',
      options: {accept: '.csv,text/csv'},
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'publishedAt',
      title: 'Valid from',
      description: 'Date and time this price list starts to apply.',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      validation: (Rule) => Rule.required(),
    }),
  ],
  orderings: [
    {
      title: 'Newest first',
      name: 'publishedAtDesc',
      by: [{field: 'publishedAt', direction: 'desc'}],
    },
  ],
  preview: {
    select: {
      filename: 'file.asset.originalFilename',
      publishedAt: 'publishedAt',
    },
    prepare({filename, publishedAt}) {
      return {
        title: filename ?? 'No file',
        subtitle: publishedAt
          ? new Date(publishedAt).toLocaleString('hr-HR', {timeZone: 'Europe/Zagreb'})
          : 'No date',
      }
    },
  },
})
