// math_engine.ts
import nerdamer from 'nerdamer';
// Load the calculus module for differentiation
require('nerdamer/Calculus'); 

export class MathGrader {

    /**
     * Cleans LaTeX specific syntax into standard math notation
     * e.g., "\frac{dy}{dt}" -> "diff(y, t)"
     * e.g., "e^{3t}" -> "e^(3*t)"
     */
    static normalizeLatex(latex: string): string {
        let clean = latex;
        
        // 1. Remove standard LaTeX noise
        clean = clean.replace(/\\left|\\right|\\/g, ''); // Remove \left, \right, and backslashes
        clean = clean.replace(/{/g, '(').replace(/}/g, ')'); // Replace {} with ()
        
        // 2. Fix explicit LaTeX fractions for derivatives
        // Matches "frac(d^2y)(dt^2)" or similar variations from OCR
        clean = clean.replace(/frac\(d\^2y\)\(dt\^2\)/g, "diff(y,t,2)");
        clean = clean.replace(/frac\(dy\)\(dt\)/g, "diff(y,t,1)");
        
        // 3. Handle shorthand notation if OCR picks it up (y'', y')
        clean = clean.replace(/y''/g, "diff(y,t,2)");
        clean = clean.replace(/y'/g, "diff(y,t,1)");

        return clean;
    }

    /**
     * Checks if a User's Function satisfies the Differential Equation
     * @param odeLatex The question text (e.g. "d^2y/dt^2 - y = 0")
     * @param userSolutionLatex The user's answer (e.g. "y = c1*e^t + c2*e^-t")
     */
    static verifyODE(odeLatex: string, userSolutionLatex: string): boolean {
        try {
            // 1. Prepare the User's Solution
            // We need to extract the RHS. e.g. "y = ..." -> just the "..."
            const userParts = userSolutionLatex.split('=');
            let userFuncStr = userParts.length > 1 ? userParts[1] : userParts[0];
            userFuncStr = this.normalizeLatex(userFuncStr);

            // 2. Prepare the ODE
            // We assume the ODE equals 0. If it has an "=", move everything to one side.
            const odeParts = odeLatex.split('=');
            let odeExpression = odeParts[0]; 
            if (odeParts.length > 1) {
                // lhs - rhs
                odeExpression = `(${odeParts[0]}) - (${odeParts[1]})`;
            }
            odeExpression = this.normalizeLatex(odeExpression);

            // 3. Perform Substitution & Verification using Nerdamer
            // We tell nerdamer: "Let y be the user's function. Evaluate the ODE."
            
            // Step 3a: Define y(t)
            const solutionRef = nerdamer(userFuncStr);
            
            // Step 3b: Calculate derivatives of the user's solution
            const y_prime = nerdamer(`diff(${userFuncStr}, t)`);
            const y_double_prime = nerdamer(`diff(${userFuncStr}, t, 2)`);

            // Step 3c: Substitute into the ODE string manually 
            // (Nerdamer has a substitute function, but manual string replacement is safer for 'diff' tokens)
            let checkExpr = odeExpression
                .replace(/diff\(y,t,2\)/g, `(${y_double_prime.text()})`)
                .replace(/diff\(y,t,1\)/g, `(${y_prime.text()})`)
                .replace(/y/g, `(${solutionRef.text()})`);

            // 4. Simplify the result
            const result = nerdamer(checkExpr).simplify().toString();
            
            console.log(`Checking: ${checkExpr} = ${result}`);
            return result === '0';

        } catch (e) {
            console.error("Math Engine Error:", e);
            return false;
        }
    }
}
