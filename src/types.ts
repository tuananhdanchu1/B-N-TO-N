export interface MathNode {
  id: string;
  parent: string; // ID of the parent box (e.g., box_daiso)
  label: string;
  classes: string;
  grade: "10" | "11" | "12";
  chapter: string;
  description: string;
  formulas: string[];
  concepts: string[];
  x: number;
  y: number;
}

export interface ParentBox {
  id: string;
  label: string;
  description: string;
  color: string;
  bgBorder: string;
  bgFill: string;
  textColor: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MindMapEdge {
  source: string;
  target: string;
  classes?: string; // 'edge-cross' | 'edge-dashed' | ''
}
