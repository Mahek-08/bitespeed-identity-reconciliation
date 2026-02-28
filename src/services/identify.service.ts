import prisma from "../utils/prisma";

interface IdentifyInput {
  email?: string;
  phoneNumber?: string;
}

export const identifyContact = async ({ email, phoneNumber }: IdentifyInput) => {
  if (!email && !phoneNumber) {
    throw new Error("Email or phoneNumber required");
  }

  // Step 1: Find matching contacts
  const matchingContacts = await prisma.contact.findMany({
    where: {
      OR: [
        email ? { email } : undefined,
        phoneNumber ? { phoneNumber } : undefined,
      ].filter(Boolean) as any,
      deletedAt: null,
    },
    orderBy: { createdAt: "asc" },
  });

  // Step 2: If no contact exists → create primary
  if (matchingContacts.length === 0) {
    const newContact = await prisma.contact.create({
      data: {
        email,
        phoneNumber,
        linkPrecedence: "primary",
      },
    });

    return {
      contact: {
        primaryContatctId: newContact.id,
        emails: email ? [email] : [],
        phoneNumbers: phoneNumber ? [phoneNumber] : [],
        secondaryContactIds: [],
      },
    };
  }

  // Step 3: Get all related contact IDs
  const relatedIds = new Set<number>();

  matchingContacts.forEach((contact) => {
    if (contact.linkPrecedence === "primary") {
      relatedIds.add(contact.id);
    } else if (contact.linkedId) {
      relatedIds.add(contact.linkedId);
    }
  });

  const primaryContacts = await prisma.contact.findMany({
    where: { id: { in: Array.from(relatedIds) } },
    orderBy: { createdAt: "asc" },
  });

  const oldestPrimary = primaryContacts[0];

  // Step 4: Merge multiple primaries
  for (let i = 1; i < primaryContacts.length; i++) {
    const primary = primaryContacts[i];
    await prisma.contact.update({
      where: { id: primary.id },
      data: {
        linkedId: oldestPrimary.id,
        linkPrecedence: "secondary",
      },
    });
  }

  // Step 5: Check if new secondary needed
  const emailExists = matchingContacts.some((c) => c.email === email);
  const phoneExists = matchingContacts.some(
    (c) => c.phoneNumber === phoneNumber
  );

  if ((email && !emailExists) || (phoneNumber && !phoneExists)) {
    await prisma.contact.create({
      data: {
        email,
        phoneNumber,
        linkedId: oldestPrimary.id,
        linkPrecedence: "secondary",
      },
    });
  }

  // Step 6: Fetch all linked contacts
  const finalContacts = await prisma.contact.findMany({
    where: {
      OR: [
        { id: oldestPrimary.id },
        { linkedId: oldestPrimary.id },
      ],
      deletedAt: null,
    },
    orderBy: { createdAt: "asc" },
  });

  const emails = [
    ...new Set(finalContacts.map((c) => c.email).filter(Boolean)),
  ] as string[];

  const phoneNumbers = [
    ...new Set(finalContacts.map((c) => c.phoneNumber).filter(Boolean)),
  ] as string[];

  const secondaryContactIds = finalContacts
    .filter((c) => c.linkPrecedence === "secondary")
    .map((c) => c.id);

  return {
    contact: {
      primaryContatctId: oldestPrimary.id,
      emails,
      phoneNumbers,
      secondaryContactIds,
    },
  };
};