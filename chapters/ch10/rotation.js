// 10장 시뮬레이션의 회전 계산. 교재 식 10.4.3 (회전 관성), 10.7.1 (회전의 제2법칙), 10.2.1·10.2.2 (등각가속도),
// 11.7.6과 11.8.3 (각운동량과 그 보존). DOM 없이 돌아가 rotation.test.js에서 시험한다.

// 입자들의 회전 관성 I = Σ m r² (10.4.3). parts = [[m, r], …]
export const inertia = parts => parts.reduce((s, [m, r]) => s + m * r * r, 0);
// 회전의 제2법칙 τ_net = Iα (10.7.1)에서 각가속도
export const angAccel = (tau, I) => tau / I;
// 정지에서 출발해 각가속도 α로 t 동안 돈 각과 각속도 (10.2.2, 10.2.1)
export const spin = (alpha, t) => ({ w: alpha * t, th: 0.5 * alpha * t * t });

// 회전의자 계의 회전 관성. 학생과 의자의 I0에 축에서 r만큼 떨어진 아령 두 개(질량 m씩)를 더한다 (10.4.3).
export const stoolInertia = (I0, m, r) => I0 + 2 * m * r * r;
// 각운동량 L = Iω (11.7.6)
export const angMom = (I, w) => I * w;
// 외부 돌림힘이 없으면 L이 그대로이므로 I_i ω_i = I_f ω_f (11.8.3)에서 바뀐 뒤의 각속도
export const omegaAfter = (Ii, wi, If) => Ii * wi / If;
