/**
 * TypeScript definitions for @wcomp/elementum/bones
 */

/** Compact bone tuple: [xPct, yPx, wPct, hPx, rPx] */
export type BoneTuple = readonly [number, number, number, number, number];

export interface BoneSnapshot {
  w: number;
  h: number;
  bones: BoneTuple[];
}

export interface ResponsiveBoneDefinition {
  breakpoints: Record<string, BoneSnapshot>;
}

export type BoneDefinition = BoneSnapshot | ResponsiveBoneDefinition;

export interface ExtractBonesOptions {
  maxBones?: number;
  minSize?: number;
}

export declare const ATOMIC_BONE_TAGS: Set<string>;

export declare function registerBones(name: string, definition: BoneDefinition): void;
export declare function registerBones(map: Record<string, BoneDefinition>): void;
export declare function getBones(name: string): BoneDefinition | null;
export declare function hasBones(name: string): boolean;
export declare function clearBones(name?: string): void;
export declare function subscribeBones(listener: (name: string | null) => void): () => void;
export declare function selectBoneSnapshot(
  definition: BoneDefinition | null | undefined,
  containerWidth?: number
): BoneSnapshot | null;
export declare function extractBonesFromElement(
  rootEl: Element,
  options?: ExtractBonesOptions
): BoneSnapshot | null;
export declare function formatBoneStyle(bone: BoneTuple): string;
