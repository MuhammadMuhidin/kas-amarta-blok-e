function normalize(value){return String(value??"").trim();}

export function findReceiptPayment({resident,selectedPeriod,payments=[]}){
  const period=normalize(selectedPeriod).slice(0,7);
  const id=normalize(resident?.id);
  if(!resident?.paid||resident.waived||resident.notApplicable||!id||!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))return null;
  const matches=payments.filter(p=>normalize(p.person_id)===id&&normalize(p.period).slice(0,7)===period);
  if(matches.length!==1||!normalize(matches[0].id))return null;
  return matches[0];
}

export function validAmount(value,minimum=0){return (typeof value==="number"||typeof value==="string"&&value.trim()!=="")&&Number.isFinite(Number(value))&&Number(value)>=minimum;}

export function formatReceiptDate(value){
  if(!value)return "";
  const date=new Date(value);
  return Number.isNaN(date.getTime())?"":date.toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Jakarta"});
}

export function formatReceiptPeriod(value){
  const period=normalize(value).slice(0,7);
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))return "";
  return new Date(`${period}-01T00:00:00+07:00`).toLocaleDateString("id-ID",{month:"long",year:"numeric",timeZone:"Asia/Jakarta"});
}

export function formatReceiptDownloadTime(date=new Date()){
  const day=date.toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Jakarta"});
  const time=date.toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:"Asia/Jakarta"}).replace(":","." );
  return `${day}, ${time} WIB`;
}

export function buildReceiptData({resident,selectedPeriod,payments,details}){
  const payment=findReceiptPayment({resident,selectedPeriod,payments});
  if(!payment||details?.status!=="ready"||details.paymentId!==payment.id)return null;
  if(!validAmount(payment.amount)||Number(payment.amount)<=0||!validAmount(details.trashAmount))return null;
  const paymentDate=formatReceiptDate(payment.date);
  if(!paymentDate)return null;
  const period=normalize(selectedPeriod).slice(0,7),cashAmount=Number(payment.amount),trashAmount=Number(details.trashAmount);
  const house=normalize(payment.person_house)||normalize(resident.house);
  if(!house)return null;
  return {period,house,paymentDate,cashAmount,trashAmount,totalAmount:cashAmount+trashAmount,paymentId:payment.id,
    receiptNo:`KWT-${payment.id}-${period.replace("-","")}`,proofId:details.proof?.id||"",fileName:`kuitansi-${house}-${period}.jpg`};
}
