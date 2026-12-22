import { z } from "zod";

const AddressSchema = z.object({
  addressLine1: z.string(),
  addressLine2: z.string().optional().nullable(),
  townOrCity: z.string(),
  county: z.string().optional().nullable(),
  postcode: z.string(),
});

const ClientSchema = z.object({
  clientId: z.number(),
  clientFirstName: z.string(),
  clientLastName: z.string(),
  clientLastNameAtBirth: z.string().optional().nullable(),
  dateOfBirth: z.string(),
  nationalInsuranceNumber: z.string().optional().nullable(),
  correspondenceAddressSource: z.string(),
  correspondenceAddress: AddressSchema.optional().nullable(),
  homeAddress: AddressSchema.optional().nullable(),
  previousApplicationAnswer: z.string().optional().nullable(),
  prevApplicationReference: z.string().optional().nullable(),
  hasNoFixedAbode: z.boolean().optional().nullable(),
  isClientCorrespondenceRecipient: z.boolean().optional().nullable(),
});

const CorrespondenceRecipientSchema = z.object({
  recipientType: z.string(),
  recipientName: z.string(),
});

const DeceasedSchema = z.object({
  deceasedId: z.number(),
  deceasedFirstName: z.string(),
  deceasedLastName: z.string(),
  deceasedDateOfBirth: z.string(),
  deceasedDateOfDeath: z.string(),
  coronersReference: z.string(),
  furtherInformation: z.string(),
  clientRelationshipToDeceased: z.string(),
});

export const ProceedingSchema = z.object({
  proceedingId: z.string(),
  proceedingName: z.string().optional().nullable(),
  proceedingDescription: z.string().optional().nullable(),
  categoryOfLaw: z.string(),
  certificateType: z.string(),
  levelOfService: z.string(),
  matterType: z.string(),
  scopeLimitationHeading: z.string(),
  scopeDescription: z.string(),
  substantiveCostLimitation: z.number(),
  clientInvolvementType: z.string(),
  meritsDecision: z.string(),
});

export const PublicBodySchema = z.object({
  publicBodyId: z.string(),
  publicBodyDescription: z.string(),
});

const ProviderSchema = z.object({
  firmName: z.string().nullable(),
  officeId: z.string(),
  emailAddress: z.string().optional().nullable(),
  officeAddress: AddressSchema.optional().nullable(),
});

const CoronersLetterSchema = z.object({
  coronersLetterId: z.string(),
  fileName: z.string(),
});

export const ApplicationSchema = z.object({
  laaReference: z.string(),
  createdAt: z.string(),
  updatedAt: z.string().optional().nullable(),
  status: z.string(),
  usedDelegatedFunctions: z.boolean().optional().nullable(),
  applicationType: z.string(),
  autoGrant: z.boolean(),
  overallDecision: z.string().optional().nullable(),
  potentialDuplicateApplications: z
    .array(
      z.object({
        laaReference: z.string(),
        status: z.string(),
      }),
    )
    .optional(),
  proceeding: ProceedingSchema,
  publicBodies: z.array(PublicBodySchema),
  provider: ProviderSchema.optional().nullable(),
  correspondenceRecipient: CorrespondenceRecipientSchema.optional().nullable(),
  client: ClientSchema,
  deceased: DeceasedSchema,
  coronersLetter: CoronersLetterSchema,
});

export const ApplicationSummarySchema = z.object({
  laaReference: z.string().nullable(),
  createdAt: z.string(),
  status: z.string().nullable(),
  overallDecision: z.string().nullable(),
});

export const CertificateSchema = z.object({
  laaReference: z.string(),
  dateCreated: z.string(),
  clientName: z.string(),
  clientAddress: AddressSchema.nullable(),
  firmName: z.string(),
  officeAddress: AddressSchema.nullable(),
  opponentDetails: z.string().array().nullable(),
  guardianName: z.string(),
  guardianAddress: z.string(),
  certificateType: z.string(),
  status: z.string(),
  effectiveDate: z.string(),
  endDate: z.string().nullable(),
  reinstatementDate: z.string().nullable(),
  costLimitation: z.number(),
  costLimitationEffectiveDate: z.string().nullable(),
  certificateLimitation: z.string(),
  proceedingName: z.string(),
  proceedingDescription: z.string(),
  categoryOfLaw: z.string(),
  currentProceedingStatus: z.string(),
  dateWorkCanCommence: z.string(),
  proceedingEndDate: z.string().nullable(),
  clientInvolvementType: z.string(),
  levelOfService: z.string(),
  dateCurrentLevelOfServiceEffective: z.string(),
  previousLevelOfService: z.string(),
  datePreviousLevelOfServiceEffective: z.string(),
  scopeLimitationHeading: z.string(),
  scopeLimitationDescription: z.string(),
});

export const HistoryEventSchema = z.object({
  timestamp: z.string(),
  actor: z.string(),
  eventReference: z.string(),
  eventData: z.record(z.string(), z.unknown()).optional().nullable(),
});
