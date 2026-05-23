const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

exports.streamAIResponse = async (prompt, model, onChunk) => {
  // Sophisticated custom responses based on input query
  let fullResponse = `I have received your prompt: "${prompt}" using the ${model} engine. As an intelligent orchestrator on the Aura AI workspace, I am analyzing your query.`;

  const query = prompt.toLowerCase();
  if (query.includes('quantum')) {
    fullResponse = `Quantum computing leverages superposition and entanglement to execute operations. In a standard multi-qubit system:
- **Superposition:** Allows qubits to represent state combinations of |0⟩ and |1⟩.
- **Entanglement:** Ensures that measurement of one qubit correlates instantly with another.
vanished gradient logic is mitigated using quantum error correction and topological stabilization.`;
  } else if (query.includes('debug') || query.includes('react') || query.includes('action')) {
    fullResponse = `To debug React Server Actions bottlenecks:
1. Ensure actions are labeled with \`"use server"\` at the top.
2. Maintain clean boundary try/catch logic to avoid exposing database trace structures.
3. Optimize payload sizes - avoid passing full complex mongoose schemas, pass simple IDs or serializable structures instead.
4. Implement concurrent transitions using the \`useTransition\` hook for optimal UI feedback.`;
  } else if (query.includes('attention') || query.includes('bottleneck') || query.includes('neural')) {
    fullResponse = `Analyzing the Layer 3 attention bottleneck:
The multi-head attention saturation is caused by weight dominance in the second attention head, where high-dot product values force softmax output to collapse into a one-hot representation, vanishing gradients in early linear layers.
**Optimization strategy:**
- Implement weight regularizations (e.g. L2 weight decay).
- Recalibrate query-key dimensions to scale dot-products by √d_k.
- Apply layer normalization pre-attention.`;
  } else if (query.includes('hello') || query.includes('hi')) {
    fullResponse = `Hello! I am Aura AI. How can I assist your developmental workflow or neural network architecture today?`;
  }

  // Tokenize the response into small chunks to simulate live streaming
  const chunks = fullResponse.split(/(\s+)/);
  
  for (let i = 0; i < chunks.length; i++) {
    const isLast = i === chunks.length - 1;
    onChunk({
      text: chunks[i],
      streaming: !isLast
    });
    // Sleep to simulate streaming latency
    await sleep(25 + Math.random() * 25);
  }
};
