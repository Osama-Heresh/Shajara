export type MemberStatus = 'alive' | 'deceased';

export interface Member {
  id: string;
  name: string;
  fatherId: string | null;
  status: MemberStatus;
  note?: string; // Limit to 5 words
}

export type BgType = 'manuscript1' | 'manuscript2' | 'manuscript3' | 'custom';

export interface Tree {
  id: string;
  name: string;
  bgType: BgType;
  bgUrl: string; // predefined pattern/gradient or base64 uploaded image
  members: Member[];
  lastModified: string;
}

export interface UserProfile {
  email: string;
  fullName: string;
  plan: 'free' | 'pro';
  createdAt: string;
}

export interface AssistantAction {
  action: 'ADD_SON' | 'ADD_BROTHER' | 'DELETE_MEMBER' | 'UPDATE_STATUS' | 'RENAME_MEMBER';
  payload: {
    targetName?: string; // Name of person to add to or modify
    fatherName?: string; // Used for context
    name?: string;       // New name, or son name, or brother name
    status?: MemberStatus;
    note?: string;
  };
}
