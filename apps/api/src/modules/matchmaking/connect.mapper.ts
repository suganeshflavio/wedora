import type { Prisma } from '@prisma/client';
import type {
  DiscoveryProfileCard,
  Gender,
  GuestMatchProfileItem,
  GuestSide,
  LookingFor,
} from '@wedora/shared-types';

export function extractPhotoUrls(photosJson: Prisma.JsonValue): string[] {
  if (!Array.isArray(photosJson)) return [];
  return photosJson.filter((item): item is string => typeof item === 'string' && item.length > 0);
}

export function mapDiscoveryCard(row: {
  eventGuestId: string;
  displayName: string;
  age: number;
  gender: Gender;
  bio: string | null;
  city: string | null;
  occupation: string | null;
  interests: string[];
  photosJson: Prisma.JsonValue;
  showAge: boolean;
  eventGuest: { guestSide: GuestSide };
}): DiscoveryProfileCard {
  return {
    eventGuestId: row.eventGuestId,
    displayName: row.displayName,
    age: row.showAge ? row.age : null,
    gender: row.gender,
    bio: row.bio,
    city: row.city,
    occupation: row.occupation,
    interests: row.interests,
    photos: extractPhotoUrls(row.photosJson),
    guestSide: row.eventGuest.guestSide,
  };
}

export function mapOwnGuestProfile(row: {
  id: string;
  eventId: string;
  eventGuestId: string;
  displayName: string;
  age: number;
  gender: Gender;
  lookingFor: LookingFor;
  bio: string | null;
  city: string | null;
  occupation: string | null;
  interests: string[];
  photosJson: Prisma.JsonValue;
  preferredMinAge: number;
  preferredMaxAge: number;
  preferredSides: GuestSide[];
  showInDiscovery: boolean;
  showAge: boolean;
  isProfileComplete: boolean;
  updatedAt: Date;
  eventGuest: { guestSide: GuestSide };
}): GuestMatchProfileItem {
  return {
    id: row.id,
    eventId: row.eventId,
    eventGuestId: row.eventGuestId,
    displayName: row.displayName,
    age: row.age,
    gender: row.gender,
    lookingFor: row.lookingFor,
    bio: row.bio,
    city: row.city,
    occupation: row.occupation,
    interests: row.interests,
    photos: extractPhotoUrls(row.photosJson),
    guestSide: row.eventGuest.guestSide,
    preferredMinAge: row.preferredMinAge,
    preferredMaxAge: row.preferredMaxAge,
    preferredSides: row.preferredSides,
    showInDiscovery: row.showInDiscovery,
    showAge: row.showAge,
    isProfileComplete: row.isProfileComplete,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function acceptsGender(lookingFor: LookingFor, gender: Gender): boolean {
  if (lookingFor === 'EVERYONE') return true;
  if (lookingFor === 'MEN') return gender === 'MAN';
  if (lookingFor === 'WOMEN') return gender === 'WOMAN';
  return false;
}

export function isPreferenceCompatible(
  caller: {
    gender: Gender;
    lookingFor: LookingFor;
    age: number;
    preferredMinAge: number;
    preferredMaxAge: number;
    preferredSides: GuestSide[];
  },
  candidate: {
    gender: Gender;
    lookingFor: LookingFor;
    age: number;
    preferredMinAge: number;
    preferredMaxAge: number;
    guestSide: GuestSide;
  },
): boolean {
  if (!acceptsGender(caller.lookingFor, candidate.gender)) return false;
  if (!acceptsGender(candidate.lookingFor, caller.gender)) return false;
  if (candidate.age < caller.preferredMinAge || candidate.age > caller.preferredMaxAge) {
    return false;
  }
  if (caller.age < candidate.preferredMinAge || caller.age > candidate.preferredMaxAge) {
    return false;
  }
  if (
    caller.preferredSides.length > 0 &&
    !caller.preferredSides.includes(candidate.guestSide)
  ) {
    return false;
  }
  return true;
}
