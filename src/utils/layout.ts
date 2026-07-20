import { Member, MemberStatus } from "../types";

export interface TreeNode {
  id: string;
  name: string;
  status: MemberStatus;
  note?: string;
  fatherId: string | null;
  children: TreeNode[];
  
  // Layout properties
  x: number;
  y: number;
  width: number;
  height: number;
  subtreeWidth: number;
  
  // Historical Chain grouping
  isChain: boolean;
  chainMembers?: { id: string; name: string; status: MemberStatus; note?: string }[];
}

export interface ConnectionLine {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  type: 'vertical' | 'horizontal' | 'orthogonal';
}

/**
 * Builds a layout tree from a list of family members.
 * Automatically groups long linear single-child lineages into compact Chain nodes.
 */
export function buildLayoutTree(members: Member[]): TreeNode[] {
  if (members.length === 0) return [];

  const memberMap = new Map<string, Member>();
  members.forEach(m => memberMap.set(m.id, m));

  // Find all children for each parent
  const childrenMap = new Map<string, Member[]>();
  members.forEach(m => {
    if (m.fatherId) {
      const list = childrenMap.get(m.fatherId) || [];
      list.push(m);
      childrenMap.set(m.fatherId, list);
    }
  });

  // Find roots: members with no father, or father not in list
  const roots = members.filter(m => !m.fatherId || !memberMap.has(m.fatherId));

  // If no obvious roots but we have members, take the ones with fewest ancestors
  const finalRoots = roots.length > 0 ? roots : [members[0]];

  // Recursive builder
  function buildNode(member: Member): TreeNode {
    const children = childrenMap.get(member.id) || [];
    const childNodes = children.map(c => buildNode(c));

    return {
      id: member.id,
      name: member.name,
      status: member.status,
      note: member.note,
      fatherId: member.fatherId,
      children: childNodes,
      x: 0,
      y: 0,
      width: 170, // default width
      height: 64, // default height
      subtreeWidth: 0,
      isChain: false,
    };
  }

  const rawTrees = finalRoots.map(r => buildNode(r));

  // Now, post-process rawTrees to compress single-child sequences into "Chain" nodes
  function compressChains(node: TreeNode): TreeNode {
    // If a node has exactly 1 child, we might have a chain
    if (node.children.length === 1) {
      const chain: TreeNode[] = [node];
      let current = node.children[0];

      // Traverse down as long as there is exactly 1 child
      while (current.children.length === 1) {
        chain.push(current);
        current = current.children[0];
      }

      // If the chain contains at least 2 nodes (e.g. Node -> Child)
      if (chain.length >= 2) {
        // Group them!
        const chainMembers = chain.map(c => ({
          id: c.id,
          name: c.name,
          status: c.status,
          note: c.note,
        }));

        // The children of this chain node will be the children of the last member's child
        const lastChild = current; // current is the first node that doesn't have exactly 1 child
        
        // We compress the children of the last child recursively
        const finalChildren = lastChild.children.map(c => compressChains(c));
        
        // Include the last child in the chain if it has no children (leaf), otherwise it starts branching
        if (lastChild.children.length === 0) {
          chainMembers.push({
            id: lastChild.id,
            name: lastChild.name,
            status: lastChild.status,
            note: lastChild.note,
          });
          
          return {
            id: node.id,
            name: `${node.name}..${lastChild.name}`,
            status: 'alive', // dummy
            fatherId: node.fatherId,
            children: [],
            x: 0,
            y: 0,
            width: 170,
            height: chainMembers.length * 48 + 24, // tall box
            subtreeWidth: 0,
            isChain: true,
            chainMembers,
          };
        } else {
          // The last child has multiple children (branching). It should be a normal node centered below the chain.
          // So the chain is everything up to the branching node.
          const branchingNode: TreeNode = {
            ...lastChild,
            children: finalChildren,
          };
          
          return {
            id: node.id,
            name: `${node.name}..chain`,
            status: 'alive',
            fatherId: node.fatherId,
            children: [branchingNode], // The branching node is centered below
            x: 0,
            y: 0,
            width: 170,
            height: chainMembers.length * 48 + 24,
            subtreeWidth: 0,
            isChain: true,
            chainMembers,
          };
        }
      }
    }

    // Normal node or branching node, recurse on children
    node.children = node.children.map(c => compressChains(c));
    return node;
  }

  return rawTrees.map(r => compressChains(r));
}

/**
 * Computes layout coordinate positions and connection lines.
 * Guarantees zero overlap by spacing out branches according to total subtree width.
 */
export function computeLayout(
  roots: TreeNode[],
  horizontalGap = 40,
  verticalGap = 90
): { nodes: TreeNode[]; lines: ConnectionLine[]; canvasWidth: number; canvasHeight: number } {
  
  const allPositionedNodes: TreeNode[] = [];
  const connectionLines: ConnectionLine[] = [];

  // Step 1: Recursively compute the subtree width of each node
  function calculateSubtreeWidth(node: TreeNode): number {
    node.width = 170;
    if (node.isChain && node.chainMembers) {
      node.height = node.chainMembers.length * 48 + 24;
    } else {
      node.height = 64;
    }

    if (node.children.length === 0) {
      node.subtreeWidth = node.width;
      return node.subtreeWidth;
    }

    let totalChildrenWidth = 0;
    node.children.forEach((child, i) => {
      const childSubtreeWidth = calculateSubtreeWidth(child);
      totalChildrenWidth += childSubtreeWidth;
      if (i < node.children.length - 1) {
        totalChildrenWidth += horizontalGap;
      }
    });

    node.subtreeWidth = Math.max(node.width, totalChildrenWidth);
    return node.subtreeWidth;
  }

  roots.forEach(r => calculateSubtreeWidth(r));

  // Step 2: Assign coordinates top-down
  // Layout multiple roots horizontally next to each other
  let currentRootX = 100;
  let maxTreeHeight = 0;

  function assignPositions(node: TreeNode, startX: number, currentY: number) {
    // Center the node inside its subtree width
    node.x = startX + (node.subtreeWidth - node.width) / 2;
    node.y = currentY;
    
    allPositionedNodes.push(node);
    maxTreeHeight = Math.max(maxTreeHeight, node.y + node.height);

    if (node.children.length === 0) return;

    // Center children subtrees
    const totalChildrenSubtreeWidth = node.children.reduce((acc, child, i) => {
      return acc + child.subtreeWidth + (i < node.children.length - 1 ? horizontalGap : 0);
    }, 0);

    let childStartX = node.x + node.width / 2 - totalChildrenSubtreeWidth / 2;
    const nextY = currentY + node.height + verticalGap;

    node.children.forEach(child => {
      assignPositions(child, childStartX, nextY);
      
      // Create connection lines
      const parentBottomX = node.x + node.width / 2;
      const parentBottomY = node.y + node.height;
      const childTopX = child.x + child.width / 2;
      const childTopY = child.y;

      if (node.children.length === 1) {
        // Draw a straight line for single child
        connectionLines.push({
          id: `line-${node.id}-${child.id}`,
          fromX: parentBottomX,
          fromY: parentBottomY,
          toX: childTopX,
          toY: childTopY,
          type: 'vertical',
        });
      } else {
        // Orthogonal connecting lines for clean branching look
        const midY = parentBottomY + verticalGap / 2;
        connectionLines.push(
          {
            id: `line-v1-${node.id}-${child.id}`,
            fromX: parentBottomX,
            fromY: parentBottomY,
            toX: parentBottomX,
            toY: midY,
            type: 'vertical',
          },
          {
            id: `line-h-${node.id}-${child.id}`,
            fromX: parentBottomX,
            fromY: midY,
            toX: childTopX,
            toY: midY,
            type: 'horizontal',
          },
          {
            id: `line-v2-${node.id}-${child.id}`,
            fromX: childTopX,
            fromY: midY,
            toX: childTopX,
            toY: childTopY,
            type: 'vertical',
          }
        );
      }

      childStartX += child.subtreeWidth + horizontalGap;
    });
  }

  roots.forEach(root => {
    assignPositions(root, currentRootX, 100);
    currentRootX += root.subtreeWidth + horizontalGap * 2;
  });

  const canvasWidth = Math.max(currentRootX - horizontalGap, 1200);
  const canvasHeight = Math.max(maxTreeHeight + 150, 800);

  return {
    nodes: allPositionedNodes,
    lines: connectionLines,
    canvasWidth,
    canvasHeight,
  };
}
