/** Who runs the site (owner, 15 Dec: business "Apocalypse", Mesa School of Business address, no phone line). Env can override. */
export const BUSINESS_NAME = process.env.NEXT_PUBLIC_BUSINESS_NAME?.trim() || "Apocalypse";
export const BUSINESS_ADDRESS = process.env.NEXT_PUBLIC_BUSINESS_ADDRESS?.trim() || "Mesa School of Business, Bengaluru, Karnataka, India";
/** Grievance officer's name (IT Rules 2011 / DPDP). Unset = the role is named without a person. */
export const GRIEVANCE_OFFICER = process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER?.trim() || null;
export const GRIEVANCE_EMAIL = process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL?.trim() || "hello@astroapocalypse.com";
