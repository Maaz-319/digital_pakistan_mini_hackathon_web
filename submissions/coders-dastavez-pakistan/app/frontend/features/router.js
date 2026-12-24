function toolsPage(path){
  switch(path){
    case '/plan': return toolPlanIndex(false)
    case '/legal': return toolPlanIndex(true)
    case '/schemes': return toolSchemePage(false)
    case '/schemes/check': return toolSchemePage(true)
    case '/complaints': return toolComplaintIndex()
    case '/complaints/track': return toolComplaintTracker()
    case '/scam-check': return toolSafetyPage()
    case '/fee-check': return feePage()
    case '/suggest': return toolSuggestions()
  }
  const plan=toolPlans.find(t=>'/plan/'+t[0]===path)
  if(plan)return toolPlanPage(plan)
  const issue=toolIssues.find(t=>'/complaints/'+t[0]===path)
  if(issue)return toolComplaintPage(issue)
  return ''
}

// Rebuild stored records from known keys only; ignore arbitrary extra fields.
function sanitizeToolState(input={}){
  const plans={}
  for(const [slug,,,ids] of toolPlans){
    const completed=toolCompleted(slug,ids,input)
    if(completed.length)plans[slug]=completed
  }
  return {plans,tickets:toolTickets(input),ideas:toolIdeas(input)}
}
state.tools=sanitizeToolState(state.tools)

