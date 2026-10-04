import React from 'react'

interface StructuredDataProps {
  data: object
}

/** Renders a JSON-LD block. `<` is escaped so CMS text can never close the script tag early. */
export default function StructuredData({ data }: StructuredDataProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
    />
  )
}
