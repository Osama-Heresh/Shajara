import { Member, Tree, UserProfile } from "../types";

// Key definitions
const STORAGE_USER_KEY = "family_tree_saas_user";
const STORAGE_TREES_KEY = "family_tree_saas_trees";

// Predefined demo/seed trees to initialize for new users
const SEED_TREES: Tree[] = [
  {
    id: "seed-tree-1",
    name: "آل عدنان",
    bgType: "manuscript1",
    bgUrl: "",
    lastModified: new Date().toISOString(),
    members: [
      { id: "1", name: "آدم", status: "deceased", fatherId: null, note: "أبو البشرية عليه السلام" },
      { id: "2", name: "شيث", status: "deceased", fatherId: "1" },
      { id: "3", name: "أنوش", status: "deceased", fatherId: "2" },
      { id: "4", name: "قينان", status: "deceased", fatherId: "3" },
      { id: "5", name: "مهلاييل", status: "deceased", fatherId: "4" },
      { id: "6", name: "يرد", status: "deceased", fatherId: "5" },
      { id: "7", name: "إدريس", status: "deceased", fatherId: "6", note: "عليه السلام" },
      { id: "8", name: "متوشلح", status: "deceased", fatherId: "7" },
      { id: "9", name: "لامك", status: "deceased", fatherId: "8" },
      { id: "10", name: "نوح", status: "deceased", fatherId: "9", note: "شيخ المرسلين عليه السلام" },
      { id: "11", name: "سام", status: "deceased", fatherId: "10" },
      { id: "12", name: "أرفخشد", status: "deceased", fatherId: "11" },
      { id: "13", name: "شالح", status: "deceased", fatherId: "12" },
      { id: "14", name: "عابر", status: "deceased", fatherId: "13" },
      { id: "15", name: "فالج", status: "deceased", fatherId: "14" },
      { id: "16", name: "رعو", status: "deceased", fatherId: "15" },
      { id: "17", name: "ساروغ", status: "deceased", fatherId: "16" },
      { id: "18", name: "ناحور", status: "deceased", fatherId: "17" },
      { id: "19", name: "تارح", status: "deceased", fatherId: "18", note: "ويقال له آزر" },
      { id: "20", name: "إبراهيم", status: "deceased", fatherId: "19", note: "خليل الله عليه السلام" },
      { id: "21", name: "إسماعيل", status: "deceased", fatherId: "20", note: "ذبيح الله عليه السلام" },
      { id: "22", name: "قيدار", status: "deceased", fatherId: "21" },
      { id: "23", name: "عدنان", status: "deceased", fatherId: "22", note: "جد العرب العدنانية" },
      { id: "24", name: "معد", status: "deceased", fatherId: "23" },
      { id: "25", name: "نزال", status: "deceased", fatherId: "24", note: "مفرع الشجرة والقبائل" },
      // Branching from Nizar (نزال)
      { id: "26", name: "مضر", status: "deceased", fatherId: "25", note: "مضر الحمراء" },
      { id: "27", name: "ربيعة", status: "deceased", fatherId: "25" },
      { id: "28", name: "أنمار", status: "deceased", fatherId: "25" },
      { id: "29", name: "إياد", status: "deceased", fatherId: "25" },
      // Sub-branches
      { id: "30", name: "إلياس", status: "deceased", fatherId: "26" },
      { id: "31", name: "الناس", status: "deceased", fatherId: "26" },
      { id: "32", name: "مدركة", status: "deceased", fatherId: "30" },
      { id: "33", name: "طابخة", status: "deceased", fatherId: "30" },
      { id: "34", name: "خزيمة", status: "deceased", fatherId: "32" },
      { id: "35", name: "كنانة", status: "deceased", fatherId: "34" },
      { id: "36", name: "النضر", status: "deceased", fatherId: "35", note: "وهو قريش" },
      { id: "37", name: "مالك", status: "deceased", fatherId: "36" },
      { id: "38", name: "فهر", status: "deceased", fatherId: "37" },
      { id: "39", name: "غالب", status: "deceased", fatherId: "38" },
      { id: "40", name: "لؤي", status: "deceased", fatherId: "39" },
      { id: "41", name: "كعب", status: "deceased", fatherId: "40" },
      { id: "42", name: "مرة", status: "deceased", fatherId: "41" },
      { id: "43", name: "كلاب", status: "deceased", fatherId: "42" },
      { id: "44", name: "قصي", status: "deceased", fatherId: "43" },
      { id: "45", name: "عبد مناف", status: "deceased", fatherId: "44" },
      { id: "46", name: "هاشم", status: "deceased", fatherId: "45" },
      { id: "47", name: "عبد المطلب", status: "deceased", fatherId: "46" },
      { id: "48", name: "عبدالله", status: "deceased", fatherId: "47" },
      { id: "49", name: "محمد ﷺ", status: "deceased", fatherId: "48", note: "سيد المرسلين وخاتم النبيين" },
    ],
  },
];

// Helper to count words
export function getWordCount(text?: string): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// Authentication Helpers
export function getUserProfile(): UserProfile | null {
  const data = localStorage.getItem(STORAGE_USER_KEY);
  if (!data) return null;
  return JSON.parse(data);
}

export function saveUserProfile(profile: UserProfile): void {
  localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(profile));
}

export function registerUser(fullName: string, email: string): UserProfile {
  const profile: UserProfile = {
    email,
    fullName,
    plan: "free", // default to free
    createdAt: new Date().toISOString(),
  };
  saveUserProfile(profile);
  
  // Seed initial data if trees do not exist
  if (!localStorage.getItem(STORAGE_TREES_KEY)) {
    localStorage.setItem(STORAGE_TREES_KEY, JSON.stringify(SEED_TREES));
  }
  
  return profile;
}

export function loginUser(email: string): UserProfile {
  // If email is provided, we log them in or create profile
  let existing = getUserProfile();
  if (!existing || existing.email !== email) {
    existing = {
      email,
      fullName: email.split("@")[0],
      plan: "free",
      createdAt: new Date().toISOString(),
    };
    saveUserProfile(existing);
  }
  
  // Ensure seed is set up
  if (!localStorage.getItem(STORAGE_TREES_KEY)) {
    localStorage.setItem(STORAGE_TREES_KEY, JSON.stringify(SEED_TREES));
  }
  
  return existing;
}

export function logoutUser(): void {
  localStorage.removeItem(STORAGE_USER_KEY);
}

// Trees Database Helpers
export function getTrees(): Tree[] {
  const data = localStorage.getItem(STORAGE_TREES_KEY);
  if (!data) {
    localStorage.setItem(STORAGE_TREES_KEY, JSON.stringify(SEED_TREES));
    return SEED_TREES;
  }
  return JSON.parse(data);
}

export function saveTrees(trees: Tree[]): void {
  localStorage.setItem(STORAGE_TREES_KEY, JSON.stringify(trees));
}

export function createTree(name: string, bgType: Tree["bgType"], bgUrl: string): Tree {
  const trees = getTrees();
  const newTree: Tree = {
    id: `tree-${Date.now()}`,
    name,
    bgType,
    bgUrl,
    members: [
      { id: `root-${Date.now()}`, name: "الأب الأكبر", status: "alive", fatherId: null, note: "مؤسس العائلة" }
    ],
    lastModified: new Date().toISOString(),
  };
  trees.push(newTree);
  saveTrees(trees);
  return newTree;
}

export function deleteTree(treeId: string): void {
  const trees = getTrees();
  const filtered = trees.filter(t => t.id !== treeId);
  saveTrees(filtered);
}

export function updateTree(treeId: string, updated: Partial<Tree>): void {
  const trees = getTrees();
  const index = trees.findIndex(t => t.id === treeId);
  if (index !== -1) {
    trees[index] = {
      ...trees[index],
      ...updated,
      lastModified: new Date().toISOString(),
    };
    saveTrees(trees);
  }
}

/**
 * Traces the lineage of a family member upwards to build a descriptive text
 * e.g., "علي بن محمد بن إبراهيم بن صالح"
 */
export function getLineageText(memberId: string, members: Member[], limit = 4): string {
  const memberMap = new Map<string, Member>();
  members.forEach(m => memberMap.set(m.id, m));

  const path: string[] = [];
  let current = memberMap.get(memberId);
  
  while (current && path.length < limit) {
    path.push(current.name);
    if (!current.fatherId) break;
    current = memberMap.get(current.fatherId);
  }

  return path.join(" بن ");
}

/**
 * Finds all members in a tree sharing a particular name.
 * Useful for disambiguating which "علي" is the father when adding relationships.
 */
export function findMembersByName(name: string, members: Member[]): { id: string; name: string; lineage: string }[] {
  const cleanSearch = name.trim();
  const matches = members.filter(m => m.name.trim() === cleanSearch);
  
  return matches.map(m => ({
    id: m.id,
    name: m.name,
    lineage: getLineageText(m.id, members),
  }));
}
