import { Helmet } from 'react-helmet-async';

interface LocalBusinessSchema {
  '@context': string;
  '@type': string;
  name: string;
  description: string;
  url: string;
  image: string;
  address: {
    '@type': string;
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  telephone: string;
  email: string;
  sameAs: string[];
  contactPoint: {
    '@type': string;
    contactType: string;
    email: string;
  };
  priceRange: string;
  openingHoursSpecification?: Array<{
    '@type': string;
    dayOfWeek: string[];
    opens: string;
    closes: string;
  }>;
}

interface FAQSchema {
  '@context': string;
  '@type': string;
  mainEntity: Array<{
    '@type': string;
    name: string;
    acceptedAnswer: {
      '@type': string;
      text: string;
    };
  }>;
}

interface CourseSchema {
  '@context': string;
  '@type': string;
  name: string;
  description: string;
  image: string;
  instructor: {
    '@type': string;
    name: string;
  };
  courseCode: string;
  duration: string;
  level: string;
}

interface EventSchema {
  '@context': string;
  '@type': string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  location: {
    '@type': string;
    name: string;
    address: {
      '@type': string;
      streetAddress: string;
      addressLocality: string;
      addressRegion: string;
    };
  };
  organizer: {
    '@type': string;
    name: string;
    url: string;
  };
}

interface BreadcrumbSchema {
  '@context': string;
  '@type': string;
  itemListElement: Array<{
    '@type': string;
    position: number;
    name: string;
    item: string;
  }>;
}

interface StructuredDataProps {
  type: 'localBusiness' | 'course' | 'event' | 'breadcrumb' | 'faq';
  data: LocalBusinessSchema | CourseSchema | EventSchema | BreadcrumbSchema | FAQSchema;
}

export function StructuredData({ type, data }: StructuredDataProps) {
  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(data)}
      </script>
    </Helmet>
  );
}

// Helper functions para criar schemas

export const createLocalBusinessSchema = (): LocalBusinessSchema => ({
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: 'Academia Boulder',
  description: 'A maior academia de escalada boulder e cross training de Sorocaba.',
  url: 'https://academiaboulder.com',
  image: 'https://cdn.sanity.io/images/4y88u6cf/production/5c7f0dbc7d1665d689cdc64ff2eb8074a119aa86-2211x1884.png?w=1200&h=630&fit=fill&bg=000&auto=format',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Av. Getúlio Vargas, 475 - Jardim São Paulo',
    addressLocality: 'Sorocaba',
    addressRegion: 'SP',
    postalCode: '18051-480',
    addressCountry: 'BR',
  },
  telephone: '+55-15-99186-9689',
  email: 'academiaboulder@gmail.com',
  sameAs: [
    'https://www.instagram.com/academiaboulder/',
    'https://www.facebook.com/academiaboulder',
  ],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'Customer Service',
    email: 'academiaboulder@gmail.com',
  },
  priceRange: 'R$ 100 - R$ 500',
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '06:00',
      closes: '10:00',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '16:00',
      closes: '21:00',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Saturday'],
      opens: '09:00',
      closes: '13:00',
    },
  ],
});

export const createCourseSchema = (
  name: string,
  description: string,
  image: string,
  level: string = 'Beginner'
): CourseSchema => ({
  '@context': 'https://schema.org',
  '@type': 'Course',
  name,
  description,
  image,
  instructor: {
    '@type': 'Person',
    name: 'Academia Boulder',
  },
  courseCode: `COURSE-${Date.now()}`,
  duration: 'P12W',
  level,
});

export const createEventSchema = (
  name: string,
  description: string,
  startDate: string,
  endDate: string,
  location: string
): EventSchema => ({
  '@context': 'https://schema.org',
  '@type': 'Event',
  name,
  description,
  startDate,
  endDate,
  location: {
    '@type': 'Place',
    name: location,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Jardim São Carlos',
      addressLocality: 'São Paulo',
      addressRegion: 'SP',
    },
  },
  organizer: {
    '@type': 'Organization',
    name: 'Academia Boulder',
    url: 'https://academiaboulder.com',
  },
});

export const createBreadcrumbSchema = (
  items: Array<{ name: string; url: string }>
): BreadcrumbSchema => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});

export const createFAQSchema = (
  faqs: Array<{ question: string; answer: string }>
): FAQSchema => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs
    .filter((item) => item?.question && item?.answer)
    .map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
});
