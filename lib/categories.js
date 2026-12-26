// Initial shop taxonomy; custom categories entered by the owner remain supported.
export const categoryNames=['کت و مانتو','شومیز','شلوار','بافت','پیراهن و سارافون','دامن','تاپ و تی‌شرت','ست زنانه','پالتو و بارانی','ژاکت و کاردیگان','پوشاک راحتی','اکسسوری'];
export const categoryList=(products=[])=>[...new Set([...categoryNames,...products.map(p=>p.category).filter(Boolean)])];
export const standardSizes=['XS','S','M','L','XL','2XL','3XL','فری‌سایز','34','36','38','40','42','44','46','48','50','52'];
