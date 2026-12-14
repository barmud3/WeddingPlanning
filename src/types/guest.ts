export const GUEST_SIDES = ['bar_family', 'inbar_family', 'friends'] as const
export type GuestSide = (typeof GUEST_SIDES)[number]

export const RSVP_STATUSES = ['pending', 'confirmed', 'declined'] as const
export type RsvpStatus = (typeof RSVP_STATUSES)[number]

export interface Guest {
  id: string
  first_name: string
  last_name: string
  side: GuestSide
  phone: string
  party_size: number
  kids_count: number
  rsvp_status: RsvpStatus
  notes: string
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export type GuestFormValues = {
  first_name: string
  last_name: string
  side: GuestSide
  phone: string
  party_size: number
  kids_count: number
  rsvp_status: RsvpStatus
  notes: string
}

export const SIDE_LABELS: Record<GuestSide, string> = {
  bar_family: 'משפחה — בר',
  inbar_family: 'משפחה — ענבר',
  friends: 'חברים',
}

export const RSVP_LABELS: Record<RsvpStatus, string> = {
  pending: 'ממתין',
  confirmed: 'אישר/ה',
  declined: 'לא מגיע/ה',
}

export function guestFullName(guest: Pick<Guest, 'first_name' | 'last_name'>): string {
  return `${guest.first_name} ${guest.last_name}`.trim()
}
