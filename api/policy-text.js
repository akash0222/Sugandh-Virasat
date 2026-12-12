export function isPlaceholder(value){
 return /^(?:test(?:i+ng)?|sample|dummy|placeholder|tbd|todo|coming soon|lorem ipsum)[.!…\s]*$/i.test(String(value??"").trim());
}
