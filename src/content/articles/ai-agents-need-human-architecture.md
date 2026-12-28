---
title: "Your AI Can Write an Agent. You Still Have to Design It."
summary: "AI can generate the loop, the tool schemas and the tests. The architecture, boundaries, checks and audit records still have to be designed by a human."
date: 2026-12-27
topic: ai
tags: [AI Agents, Workflows, Architecture, Auditability]
lang: en
---

I spent several evenings studying how agents and workflows are built, reading the code line by line in VS Code, and running pieces of the support-channel exercise against a local model. The code worked. But the more interesting lesson was not that an AI can generate an agent.

It was this: **the AI can write the code, but the architecture, boundaries, checks, and records have to come from a human.**

That sounds obvious until you watch how easily an agent can go off-course. A model can call the wrong tool, invent a detail, wander into an unrelated topic, or confidently describe a change that never happened. If you just ask an AI to "write an agent for customer support" and ship the result, you are trusting a system whose behavior you have not really audited.

Here is what I learned from taking one small example apart, and the questions I now ask before calling an agent "done."

## 1. Start with the smallest amount of autonomy that works

The exercise I worked through starts with a narrow task: answer a customer message. Most messages fall into one of three buckets, a baggage question, a flight disruption, or something else.

A tempting design is to hand all of that to one agent and let it decide everything. A calmer design starts with a **workflow** at the front door:

1. Send the customer message to a model and ask for **one label**.
2. Let ordinary Python code read that label and choose the next step.
3. If the label is unknown, send the message to a human.

The model's entire decision in that first step is a single word. It does not pick the path. It does not decide how many steps happen next. It does not call the next model. My code does that.

```
customer message
      |
  classify()          -> the model returns one word
      |
  handlers.get(label) -> Python picks the path
      |
      +-- baggage    -> answer with the policy
      +-- disruption -> run the agent
      +-- anything else -> hand to a human
```

The surprising part is how much safety comes from that shape. The model cannot invent a route because the only routes are keys in a Python dictionary. If it outputs garbage, the lookup falls back to a person. If it tries to write a long answer, the request caps the output tokens. The model is doing one small job inside a system I can read.

That is the first practical rule I took away: **use a workflow when the steps are known, and only reach for an agent when the path genuinely has to be discovered as you go.**

## 2. The model does not run tools. Your code does.

The second lesson was where my mental model needed correcting.

When a model returns a tool call, nothing has actually happened yet. The model is handing back a note that says, in effect: *"Please run the tool named `get_booking` with this input."* The response is just data.

Your code reads that response. If the stop reason says the model is done, you return its answer. If it says the model wants a tool, your loop walks through the response and calls the matching Python function itself.

Roughly, the loop does this:

```
for turn in range(1, MAX_TURNS + 1):
    response = call_the_model(messages, tools)
    messages.append(assistant_reply)

    if response.finished:
        return the_reply

    if response.stop_reason != "tool_use":
        return hand_to_human()

    results = []
    for block in response.content:
        if block.type == "tool_use":
            result = run_tool(block.name, block.input)
            log_tool_call(block.name, block.input, result)
            results.append(tool_result_for(block, result))

    messages.append(results)
```

Two things matter here.

First, **the tool execution happens in my code**, not in the model. That is good news: it means I control what the tool can do, what it returns, and what gets recorded.

Second, **the loop needs a hard stop**. Agents can go around in circles. The exercise sets a turn cap, ten turns, and when the loop reaches the limit, it stops and hands the customer to a person. That is not a failure. It is the limit doing its job.

Every tool call, input, and result also gets written to a trace file. The model cannot skip that line because the model is not the one writing it. The trace is created by the same code that ran the tool.

## 3. Keep the irreversible action in fixed code

The most important design choice in the whole example is not the model. It is the missing tool.

For a disrupted booking, the agent can look up the booking, search for flights, and propose a better flight. It cannot rebook the trip. The `rebook_trip` function is simply not in the list of tools the agent is allowed to call. That is stronger than a prompt that says "please don't rebook without asking."

Instead, the safe path looks like this:

1. The agent investigates and produces a **proposal**, a flight number and a reason.
2. Fixed code checks the proposal: does the flight exist, is it on the right route, are there enough seats?
3. Code builds the confirmation question from the booking data, not from the model's wording.
4. A real person must type `yes`. Only the exact word counts; an empty line or "maybe" means no.
5. Code records the approval **before** changing anything, then makes the change, then records that it happened.

Notice the order. The approval is written first, then the change happens, then the change is logged. If the program crashes halfway through, the record still shows what was allowed. That is the kind of detail a prompt alone can never guarantee.

There is a broader lesson here for anyone building agent systems: **decide which actions must never go wrong, then move those actions out of the model's hands.** Let the model help with the open-ended part, searching, reading, comparing, drafting, and put the delicate step behind checks, a human confirmation, and a log.

## 4. Auditability is a code property, not a prompt property

One reason I kept opening the trace and audit files was to see how the system explained itself after the fact.

The trace answers: *what did the agent do?* Which tool did it call, with what input, what came back, and on which turn?

The audit log answers: *what was decided about the booking?* Who approved it, what exact question they saw, what they typed, and which booking changed.

Both records share a run ID. That means you can start from a booking change and walk backward to everything the agent saw before it proposed the change.

This is the practical test I now apply to agent designs: **if something goes wrong, can I reconstruct the path from records written by code I control?** If the answer depends on the model remembering what it did, or on someone having enabled the right log level in a prompt, the answer is no.

## 5. Where the loop runs is an architecture decision too

The exercise also pushes you to choose *where* each workload runs. A short baggage reply with a two-second target does not need a hosted agent platform. A long background audit might. A conversation carrying sensitive data may have rules that rule out a managed loop entirely.

That decision is not about what looks modern. It is about control, data, and operations: who owns the loop, where the data goes, who is on call when it fails. A self-hosted loop means my code owns the limits and the logs. A managed loop can be the right answer when the task is long-running and no platform team wants to operate it.

In practice, I found that the choice becomes much clearer once I can see the loop in the code. That is why the Python version of this exercise was useful: there was no framework hiding the steps.

## 6. What running with a local model taught me

To keep practicing without burning API credit, I pointed the same Anthropic-compatible client at a local Ollama endpoint and ran the router with a local model.

That brought its own small lesson: the model is a replaceable part, but the architecture around it is not. I had to set the base URL correctly and supply a dummy key the client required. Once that was in place, the same code called a different model.

Is a local model the same as a frontier API model? No, and I would not present its labels as if they came from Claude. But that is exactly the point. The system's structure, the router, the handler map, the turn limit, the audit trail, stayed the same while the model changed.

## A short checklist I would use before shipping an agent

- **Who decides the next step?** If it is code, call it a workflow. If it is the model, make sure you have a turn cap and a way to stop.
- **Where are tools executed?** In your code, with a written record of every call and result.
- **Which action is irreversible?** Keep it out of the agent's tool list. Put it behind a check and a human confirmation.
- **What does the audit line contain?** Who approved, what question they saw, what they typed, and a link to the run.
- **What happens on an unknown answer?** Default to a human, not to a guess.
- **Can you explain the loop to someone else?** If the framework hides it, read until you can.

## Final thought

AI is very good at producing the code for a workflow or an agent. It can generate the loop, the tool schemas, the test cases, and the comments. I would not pretend otherwise.

But the decisions that make the system trustworthy, where autonomy starts and stops, which tools exist, what must be confirmed, what must be logged, and what happens when the model is confused, are design decisions. They come from understanding the problem and reading the code carefully.

The AI can write the agent. The human still has to decide what the agent is allowed to be.
