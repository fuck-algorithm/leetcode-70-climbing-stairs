import type { Language } from '../../types';

/**
 * 代码与锚点映射：锚点写在注释里（`// anchor:read`），
 * 高亮行数由锚点注释所在的「上一行语义行」推导，避免硬编码行号。
 */
export interface RawArtifact {
  language: Language;
  code: string;
}

const JAVA = `class Solution {
    public int climbStairs(int n) {
        // anchor:init
        int p = 0, q = 0, r = 1;
        // anchor:loop
        for (int i = 1; i <= n; i++) {
            // anchor:read
            p = q;
            // anchor:carry
            q = r;
            // anchor:compute
            r = p + q;
            // anchor:slide
        }
        // anchor:return
        return r;
    }
}`;

const PYTHON = `class Solution:
    def climbStairs(self, n: int) -> int:
        # anchor:init
        p, q, r = 0, 0, 1
        # anchor:loop
        for i in range(1, n + 1):
            # anchor:read
            p = q
            # anchor:carry
            q = r
            # anchor:compute
            r = p + q
            # anchor:slide
        # anchor:return
        return r`;

const GO = `func climbStairs(n int) int {
    // anchor:init
    p, q, r := 0, 0, 1
    // anchor:loop
    for i := 1; i <= n; i++ {
        // anchor:read
        p = q
        // anchor:carry
        q = r
        // anchor:compute
        r = p + q
        // anchor:slide
    }
    // anchor:return
    return r
}`;

const JAVASCRIPT = `function climbStairs(n) {
  // anchor:init
  let p = 0, q = 0, r = 1;
  // anchor:loop
  for (let i = 1; i <= n; i++) {
    // anchor:read
    p = q;
    // anchor:carry
    q = r;
    // anchor:compute
    r = p + q;
    // anchor:slide
  }
  // anchor:return
  return r;
}`;

const JAVA_MATRIX = `class Solution {
    public int climbStairs(int n) {
        // anchor:init
        long[][] base = {{1, 1}, {1, 0}};
        long[][] res = {{1, 0}, {0, 1}};
        // anchor:read
        while (n > 0) {
            // anchor:multiply
            if ((n & 1) == 1) res = mul(res, base);
            // anchor:square
            base = mul(base, base);
            // anchor:shift
            n >>= 1;
        }
        // anchor:return
        return (int) res[0][0];
    }
    // anchor:multiply
    private long[][] mul(long[][] a, long[][] b) {
        long[][] c = new long[2][2];
        for (int i = 0; i < 2; i++)
            for (int j = 0; j < 2; j++)
                c[i][j] = a[i][0] * b[0][j] + a[i][1] * b[1][j];
        return c;
    }
}`;

const PYTHON_MATRIX = `class Solution:
    def climbStairs(self, n: int) -> int:
        # anchor:init
        base = [[1, 1], [1, 0]]
        res = [[1, 0], [0, 1]]
        # anchor:read
        while n > 0:
            # anchor:multiply
            if n & 1:
                res = self.mul(res, base)
            # anchor:square
            base = self.mul(base, base)
            # anchor:shift
            n >>= 1
        # anchor:return
        return res[0][0]

    # anchor:multiply
    def mul(self, a, b):
        return [[a[i][0] * b[0][j] + a[i][1] * b[1][j] for j in range(2)] for i in range(2)]`;

const GO_MATRIX = `func climbStairs(n int) int {
    // anchor:init
    base := [2][2]int{{1, 1}, {1, 0}}
    res := [2][2]int{{1, 0}, {0, 1}}
    // anchor:read
    for n > 0 {
        // anchor:multiply
        if n&1 == 1 {
            res = mul(res, base)
        }
        // anchor:square
        base = mul(base, base)
        // anchor:shift
        n >>= 1
    }
    // anchor:return
    return res[0][0]
}

// anchor:multiply
func mul(a, b [2][2]int) [2][2]int {
    var c [2][2]int
    for i := 0; i < 2; i++ {
        for j := 0; j < 2; j++ {
            c[i][j] = a[i][0]*b[0][j] + a[i][1]*b[1][j]
        }
    }
    return c
}`;

const JAVASCRIPT_MATRIX = `function climbStairs(n) {
  // anchor:init
  let base = [[1, 1], [1, 0]];
  let res = [[1, 0], [0, 1]];
  // anchor:read
  while (n > 0) {
    // anchor:multiply
    if (n & 1) res = mul(res, base);
    // anchor:square
    base = mul(base, base);
    // anchor:shift
    n >>= 1;
  }
  // anchor:return
  return res[0][0];
}

// anchor:multiply
function mul(a, b) {
  return [
    [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
    [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]]
  ];
}`;

const JAVA_FORMULA = `class Solution {
    public int climbStairs(int n) {
        // anchor:init
        double sqrt5 = Math.sqrt(5);
        double phi = (1 + sqrt5) / 2;
        double psi = (1 - sqrt5) / 2;
        // anchor:power
        double phiPow = Math.pow(phi, n + 1);
        double psiPow = Math.pow(psi, n + 1);
        // anchor:subtract
        double diff = phiPow - psiPow;
        // anchor:divide
        double quotient = diff / sqrt5;
        // anchor:round
        double result = Math.round(quotient);
        // anchor:return
        return (int) result;
    }
}`;

const PYTHON_FORMULA = `class Solution:
    def climbStairs(self, n: int) -> int:
        # anchor:init
        sqrt5 = 5 ** 0.5
        phi = (1 + sqrt5) / 2
        psi = (1 - sqrt5) / 2
        # anchor:power
        phi_pow = phi ** (n + 1)
        psi_pow = psi ** (n + 1)
        # anchor:subtract
        diff = phi_pow - psi_pow
        # anchor:divide
        quotient = diff / sqrt5
        # anchor:round
        result = round(quotient)
        # anchor:return
        return int(result)`;

const GO_FORMULA = `func climbStairs(n int) int {
    // anchor:init
    sqrt5 := math.Sqrt(5)
    phi := (1 + sqrt5) / 2
    psi := (1 - sqrt5) / 2
    // anchor:power
    phiPow := math.Pow(phi, float64(n+1))
    psiPow := math.Pow(psi, float64(n+1))
    // anchor:subtract
    diff := phiPow - psiPow
    // anchor:divide
    quotient := diff / sqrt5
    // anchor:round
    result := math.Round(quotient)
    // anchor:return
    return int(result)
}`;

const JAVASCRIPT_FORMULA = `function climbStairs(n) {
  // anchor:init
  const sqrt5 = Math.sqrt(5);
  const phi = (1 + sqrt5) / 2;
  const psi = (1 - sqrt5) / 2;
  // anchor:power
  const phiPow = Math.pow(phi, n + 1);
  const psiPow = Math.pow(psi, n + 1);
  // anchor:subtract
  const diff = phiPow - psiPow;
  // anchor:divide
  const quotient = diff / sqrt5;
  // anchor:round
  const result = Math.round(quotient);
  // anchor:return
  return result;
}`;

const RAW_SET = {
  dp: {
    java: JAVA,
    python: PYTHON,
    go: GO,
    javascript: JAVASCRIPT
  },
  matrix: {
    java: JAVA_MATRIX,
    python: PYTHON_MATRIX,
    go: GO_MATRIX,
    javascript: JAVASCRIPT_MATRIX
  },
  formula: {
    java: JAVA_FORMULA,
    python: PYTHON_FORMULA,
    go: GO_FORMULA,
    javascript: JAVASCRIPT_FORMULA
  }
} as const;

const ANCHOR_PATTERN = /anchor:([\w-]+)/;

/**
 * 锚点注释本身单独成行：高亮取「注释行的上一行」，
 * 若注释在块末尾紧贴右花括号，则取注释行本身（该行没有代码，不会误导）。
 */
export function buildAnchorLineMap(code: string): Record<string, number[]> {
  const lines = code.split('\n');
  const map: Record<string, number[]> = {};
  lines.forEach((line, index) => {
    const match = line.match(ANCHOR_PATTERN);
    if (!match) {
      return;
    }
    const previousLine = index > 0 ? lines[index - 1].trim() : '';
    const hasCode = previousLine.length > 0 && !previousLine.endsWith('{') && !previousLine.endsWith(':');
    map[match[1]] = [hasCode ? index : index + 1];
  });
  return map;
}

export type SolutionKind = keyof typeof RAW_SET;

export function buildCodes(kind: SolutionKind): Record<Language, { language: Language; code: string; anchorLineMap: Record<string, number[]> }> {
  const raw = RAW_SET[kind];
  const result = {} as Record<Language, { language: Language; code: string; anchorLineMap: Record<string, number[]> }>;
  (Object.keys(raw) as Language[]).forEach((language) => {
    const code = raw[language];
    result[language] = { language, code, anchorLineMap: buildAnchorLineMap(code) };
  });
  return result;
}
