export const orderContent = {
  label: 'Saltprint — Vol. 01',
  badge: 'Limited edition',
  title: 'From Where You Stand',
  description:
    '33 photographers. One independent photography archive. Limited to 40 numbered sale copies.',
  price: '14 €',
  basePrice: 'Base price (bazna cijena): 14 €',
  gallery: [
    {src: '/images/order-gallery-1', alt: 'Saltprint Vol. 01 cover, From Where You Stand'},
    {src: '/images/order-gallery-2', alt: 'Open magazine spread with black and white photographs'},
    {src: '/images/order-gallery-3', alt: 'Open magazine spread with the Chapter I. Black & White title page'},
    {src: '/images/order-gallery-4', alt: 'Open magazine spread with colour photographs'},
    {src: '/images/order-gallery-5', alt: 'Open magazine spread with the Stories Behind the Shots pages'},
  ],
  croatia: {
    buttonLabel: 'Order · Croatia',
    note: 'Delivery to a BOX NOW parcel locker',
    shipping: '+ 4 € shipping',
  },
  international: {
    buttonLabel: 'Order · International',
    note: 'Shipping outside Croatia',
    shipping: '+ 8 € shipping',
  },
  soldOutLabel: 'Sold out',
  startsLabel: 'Orders start 5.12.2026 6pm CET',
  note: 'Secure checkout powered by Stripe',
  kofi: {
    label: 'Get free digital copy here',
    startsLabel: 'Free digital copy available from 5.12.2026 6pm CET',
    href: 'https://ko-fi.com/s/cd33c7df70',
  },
};

export const orderLinks = {
  croatia: (import.meta.env.PUBLIC_STRIPE_LINK_CROATIA ?? '').trim(),
  international: (import.meta.env.PUBLIC_STRIPE_LINK_INTERNATIONAL ?? '').trim(),
};

export const ordersOpen = false;

export const orderAvailable =
  Boolean(orderLinks.croatia && orderLinks.international) || import.meta.env.DEV;
