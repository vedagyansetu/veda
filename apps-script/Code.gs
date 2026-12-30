/** VedaGyanSetu public enquiry endpoint.
 * Configure Script Properties before deployment:
 * SPREADSHEET_ID, NOTIFICATION_EMAIL, ALLOWED_ORIGIN, ACK_ENABLED
 */
const HEADERS = ['Inquiry ID','Submitted At','Full Name','Email','Country','Phone','Organization','Service','Budget','Timeline','Description','Status','Notification Email','Customer Acknowledgement','Source'];
function setupVedaGyanSetu() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SPREADSHEET_ID')) throw new Error('Set SPREADSHEET_ID in Project Settings → Script Properties first.');
  const ss = SpreadsheetApp.openById(p.getProperty('SPREADSHEET_ID'));
  ensureSheet_(ss, 'Enquiries', HEADERS);
  ensureSheet_(ss, 'Settings', ['Setting','Value']);
  ensureSheet_(ss, 'Activity Log', ['Timestamp','Inquiry ID','Event','Details']);
  log_(ss, '', 'INITIALIZED', 'Enquiry sheets checked or created.');
  return 'Setup complete';
}
function doPost(e) {
  let result;
  let parentOrigin = '';
  try {
    const payload = JSON.parse((e && e.parameter && e.parameter.payload) || '{}');
    parentOrigin = String(payload.parentOrigin || '');
    const allowedOrigin = PropertiesService.getScriptProperties().getProperty('ALLOWED_ORIGIN') || '';
    if (!allowedOrigin || parentOrigin !== allowedOrigin) {
      result = {type:'vgs-enquiry-result', ok:false, message:'This website is not authorized to submit enquiries.'};
    } else {
      result = processEnquiry_(payload);
      if (!result.type) result.type = 'vgs-enquiry-result';
    }
  } catch (err) {
    result = {type:'vgs-enquiry-result', ok:false, message:'We could not process this enquiry. Please try again or contact us by email.'};
    console.error(err && err.stack ? err.stack : err);
  }
  const safe = JSON.stringify(result).replace(/</g, '\\u003c');
  const targetOrigin = parentOrigin || PropertiesService.getScriptProperties().getProperty('ALLOWED_ORIGIN') || 'null';
  return HtmlService.createHtmlOutput('<!doctype html><html><body><script>window.parent.postMessage('+safe+', '+JSON.stringify(targetOrigin)+');</script>Submission processed.</body></html>')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function processEnquiry_(p) {
  const props = PropertiesService.getScriptProperties();
  const spreadsheetId = props.getProperty('SPREADSHEET_ID');
  const notifyTo = props.getProperty('NOTIFICATION_EMAIL') || 'vedagyanseturesearchsolutions@gmail.com';
  if (!spreadsheetId) throw new Error('Missing SPREADSHEET_ID script property.');
  if (p.website) return {ok:false, message:'Unable to submit this enquiry.'};
  const data = {
    fullName: clean_(p.fullName,100), email: clean_(p.email,254).toLowerCase(), country: clean_(p.country,80),
    phone: clean_(p.phone,40), organization: clean_(p.organization,150), service: clean_(p.service,120),
    budget: clean_(p.budget,80), timeline: clean_(p.timeline,80), description: clean_(p.description,5000), consent: p.consent === true || p.consent === 'true'
  };
  if (!data.fullName || !validEmail_(data.email) || !data.country || !data.service || data.description.length < 20 || !data.consent) {
    return {ok:false, message:'Please check the required fields and consent checkbox, then try again.'};
  }
  if (!rateAllowed_(data.email)) return {ok:false, message:'Too many enquiries were submitted recently. Please try again later.'};
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ensureSheet_(ss,'Enquiries',HEADERS);
    const inquiryId = nextInquiryId_(sheet);
    const now = new Date();
    sheet.appendRow([inquiryId,now,data.fullName,data.email,data.country,data.phone,data.organization,data.service,data.budget,data.timeline,data.description,'New','Pending','Pending','Website']);
    log_(ss,inquiryId,'ENQUIRY_SAVED','New website enquiry stored.');
    let notification = 'Not sent';
    try {
      MailApp.sendEmail({to:notifyTo, subject:'New website enquiry — '+inquiryId, body:notificationText_(data,inquiryId), htmlBody:notificationHtml_(data,inquiryId), name:'VedaGyanSetu Research Solutions', replyTo:data.email});
      notification='Sent'; log_(ss,inquiryId,'NOTIFICATION_SENT',notifyTo);
    } catch(mailErr) { notification='Failed'; log_(ss,inquiryId,'NOTIFICATION_FAILED',String(mailErr)); }
    let acknowledgement='Disabled';
    if ((props.getProperty('ACK_ENABLED') || 'true').toLowerCase()==='true') {
      try {
        MailApp.sendEmail({to:data.email,subject:'We have received your enquiry — VedaGyanSetu Research Solutions',body:ackText_(data,inquiryId),htmlBody:ackHtml_(data,inquiryId),name:'VedaGyanSetu Research Solutions',replyTo:notifyTo});
        acknowledgement='Sent'; log_(ss,inquiryId,'ACKNOWLEDGEMENT_SENT',data.email);
      } catch(mailErr) { acknowledgement='Failed'; log_(ss,inquiryId,'ACKNOWLEDGEMENT_FAILED',String(mailErr)); }
    }
    sheet.getRange(sheet.getLastRow(),13,1,2).setValues([[notification,acknowledgement]]);
    return {type:'vgs-enquiry-result',ok:true,inquiryId:inquiryId};
  } finally { lock.releaseLock(); }
}
function ensureSheet_(ss,name,headers) {
  let sh=ss.getSheetByName(name); if(!sh) sh=ss.insertSheet(name);
  if(sh.getLastRow()===0) { sh.appendRow(headers); sh.setFrozenRows(1); sh.getRange(1,1,1,headers.length).setFontWeight('bold').setBackground('#0b1b3b').setFontColor('#ffffff'); }
  return sh;
}
function clean_(v,max){return String(v==null?'':v).replace(/[\u0000-\u001F\u007F]/g,' ').trim().slice(0,max);}
function validEmail_(v){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);}
function nextInquiryId_(sheet){const year=new Date().getFullYear();const prefix='VGS-'+year+'-';const last=sheet.getLastRow();let n=0;if(last>1){const id=String(sheet.getRange(last,1).getValue());const m=id.match(new RegExp('^VGS-'+year+'-(\\d+)$'));if(m)n=Number(m[1]);}return prefix+String(n+1).padStart(4,'0');}
function rateAllowed_(email){const digest=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,email);const key='vgs_'+Utilities.base64EncodeWebSafe(digest).slice(0,30);const cache=CacheService.getScriptCache();const n=Number(cache.get(key)||0);if(n>=5)return false;cache.put(key,String(n+1),600);return true;}
function log_(ss,id,event,details){const sh=ensureSheet_(ss,'Activity Log',['Timestamp','Inquiry ID','Event','Details']);sh.appendRow([new Date(),id,event,String(details||'').slice(0,500)]);}
function esc_(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function notificationText_(d,id){return 'New enquiry '+id+'\nName: '+d.fullName+'\nEmail: '+d.email+'\nCountry: '+d.country+'\nPhone: '+d.phone+'\nOrganization: '+d.organization+'\nService: '+d.service+'\nBudget: '+d.budget+'\nTimeline: '+d.timeline+'\n\nDescription:\n'+d.description;}
function notificationHtml_(d,id){return '<h2>New website enquiry</h2><p><b>Reference:</b> '+esc_(id)+'</p><table>'+[['Name',d.fullName],['Email',d.email],['Country',d.country],['Phone',d.phone],['Organization',d.organization],['Service',d.service],['Budget',d.budget],['Timeline',d.timeline]].map(x=>'<tr><td><b>'+x[0]+'</b></td><td>'+esc_(x[1])+'</td></tr>').join('')+'</table><h3>Project description</h3><p>'+esc_(d.description).replace(/\n/g,'<br>')+'</p>' ;}
function ackText_(d,id){return 'Dear '+d.fullName+',\n\nThank you for contacting VedaGyanSetu Research Solutions. We have received your enquiry about '+d.service+'. Your reference number is '+id+'. Our team will review your requirements and contact you using the details provided.\n\nBest regards,\nVedaGyanSetu Research Solutions\nvedagyanseturesearchsolutions@gmail.com';}
function ackHtml_(d,id){return '<p>Dear '+esc_(d.fullName)+',</p><p>Thank you for contacting <b>VedaGyanSetu Research Solutions</b>. We have received your enquiry about <b>'+esc_(d.service)+'</b>.</p><p>Your reference number is <b>'+esc_(id)+'</b>.</p><p>Our team will review your requirements and contact you using the details provided.</p><p>Best regards,<br>VedaGyanSetu Research Solutions<br>vedagyanseturesearchsolutions@gmail.com</p>';}
