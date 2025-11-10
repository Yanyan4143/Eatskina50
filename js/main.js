// --- Data & DOM Elements ---
let inventory=[], cart={};
const inventoryEl=document.getElementById('inventory');
const cartLinesEl=document.getElementById('cartLines');
const subtotalEl=document.getElementById('subtotal');
const changeOutputEl=document.getElementById('changeOutput');
const searchInput=document.getElementById('search');
const categoryFilter=document.getElementById('categoryFilter');
const menuBtn=document.getElementById('menuBtn');
const menuBtnMobile=document.getElementById('menuBtnMobile');
const cartPanel=document.getElementById('cartPanel');
const historyPanel=document.getElementById('historyPanel');
const cashInput=document.getElementById('cashInput');
const addItemModal=document.getElementById('addItemModal');
const newItemName=document.getElementById('newItemName');
const newItemPrice=document.getElementById('newItemPrice');
const newItemCategory=document.getElementById('newItemCategory');
const newItemImage=document.getElementById('newItemImage');
const removeItemModal = document.getElementById('removeItemModal');
const removeItemList = document.getElementById('removeItemList');
const cancelRemoveItem = document.getElementById('cancelRemoveItem');
const openRemove = document.getElementById('openRemove');
const openAdd = document.getElementById('openAdd');
const burgerBtn = document.getElementById('burgerBtn');
const burgerDropdown = document.getElementById('burgerDropdown');
const cartBtnMobile = document.getElementById('cartBtnMobile');
const exportButtons = document.getElementById('exportButtons');
const currentUser = JSON.parse(localStorage.getItem('pos_user') || '{}');
const logoutBtn = document.getElementById('logoutBtn');

// --- UID & Storage ---
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function saveInv(){localStorage.setItem('pos_inventory_v1',JSON.stringify(inventory));}
function loadInv(){try{inventory=JSON.parse(localStorage.getItem('pos_inventory_v1'))||[];}catch(e){inventory=[];}}
function loadHistory(){try{return JSON.parse(localStorage.getItem('pos_history_v1'))||[];}catch(e){return[];}}
function saveHistory(h){localStorage.setItem('pos_history_v1',JSON.stringify(h));}

// --- Inventory Rendering ---
function renderInventory(){
    const search=searchInput.value.toLowerCase();
    const category=categoryFilter.value;
    inventoryEl.innerHTML='';
    inventory.filter(it=>(category==='all'||it.category===category)&&(it.name.toLowerCase().includes(search)||it.code?.toLowerCase().includes(search))).forEach(it=>{
        const el=document.createElement('div');
        el.className='item';
        el.innerHTML=`
        ${it.image?`<img src='${it.image}' alt='${it.name}'>`:''}
        <div class="item-content">
            <strong>${it.name}</strong>
            <div>Category: ${it.category}</div>
            <div>₱${it.price.toFixed(2)}</div>
            <button onclick="addToCart('${it.id}')">Add</button>
        </div>`;
        inventoryEl.appendChild(el);
    });
}

// --- Cart Functions ---
function addToCart(id){
    const it=inventory.find(x=>x.id===id); if(!it) return;
    if(!cart[id]) cart[id]={item:it,qty:0};
    cart[id].qty+=1;
    renderCart();
}
function renderCart(){
    cartLinesEl.innerHTML='';
    Object.values(cart).forEach(line=>{
        const l=document.createElement('div');
        l.className='line';
        l.style.display='flex';
        l.style.justifyContent='space-between';
        l.style.alignItems='center';

        // Left side: image + name
        const leftDiv = document.createElement('div');
        leftDiv.style.display = 'flex';
        leftDiv.style.gap = '8px';
        leftDiv.style.alignItems = 'center';
        if(line.item.image){
            const img = document.createElement('img');
            img.src = line.item.image;
            img.style.width = '48px';
            img.style.height = '48px';
            img.style.objectFit = 'cover';
            img.style.borderRadius = '6px';
            leftDiv.appendChild(img);
        }

        const infoDiv = document.createElement('div');
        infoDiv.style.minWidth = '0';
        infoDiv.innerHTML = `<div style='font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>${line.item.name}</div>
                             <div style='font-size:12px;opacity:0.8'>₱${(line.item.price*line.qty).toFixed(2)} x ${line.qty} = ₱${(line.item.price*line.qty).toFixed(2)}</div>`;
        leftDiv.appendChild(infoDiv);

        // Right side: qty buttons
        const rightDiv = document.createElement('div');
        rightDiv.style.display = 'flex';
        rightDiv.style.flexDirection = 'column';
        rightDiv.style.gap = '6px';
        rightDiv.style.alignItems = 'flex-end';

        const btnContainer = document.createElement('div');
        btnContainer.style.display = 'flex';
        btnContainer.style.gap = '6px';

        const minusBtn = document.createElement('button');
        minusBtn.textContent = '-';
        minusBtn.onclick = ()=>changeQty(line.item.id,-1);
        minusBtn.classList.add('qty-btn', 'minus');

        const plusBtn = document.createElement('button');
        plusBtn.textContent = '+';
        plusBtn.onclick = ()=>changeQty(line.item.id,1);
        plusBtn.classList.add('qty-btn', 'plus');

        btnContainer.appendChild(minusBtn);
        btnContainer.appendChild(plusBtn);
        rightDiv.appendChild(btnContainer);

        l.appendChild(leftDiv);
        l.appendChild(rightDiv);

        cartLinesEl.appendChild(l);
    });

    subtotalEl.textContent='₱'+Object.values(cart).reduce((s,l)=>s+l.item.price*l.qty,0).toFixed(2);
    updateSales();
}

function changeQty(id,delta){if(!cart[id]) return;cart[id].qty+=delta;if(cart[id].qty<=0) delete cart[id]; renderCart();}
function clearCart(){cart={}; renderCart();}
function parseCurrencyInput(v){const cleaned=String(v).replace(/[^0-9.\-]/g,'');const n=parseFloat(cleaned);return isNaN(n)?0:n;}
function updateSales(){const subtotal=Object.values(cart).reduce((s,l)=>s+l.item.price*l.qty,0);const cash=parseCurrencyInput(cashInput.value);const change=cash-subtotal;changeOutputEl.textContent=(change>=0?change:0).toFixed(2);}

// --- Sales History ---
function renderHistory(){
    const hist = loadHistory();
    const historyListEl = document.getElementById('historyList');
    historyListEl.innerHTML = '';
    if(!hist.length){
        historyListEl.innerHTML = '<div style="text-align:center;opacity:0.7">No sales yet</div>';
        return;
    }
    hist.forEach(s => {
        const el = document.createElement('div');
        el.className = 'history-line';
        el.style.justifyContent = 'space-between';

        const t = new Date(s.time);
        const options = { month: 'long', day: 'numeric' };
        const dateStr = `${t.toLocaleString('en-US', options)} / ${t.getHours()}:${t.getMinutes().toString().padStart(2,'0')}`;

        el.innerHTML = `<div style='flex:1'>${dateStr}</div><div style='min-width:80px;text-align:right;font-weight:700'>₱${s.subtotal.toFixed(2)}</div>`;

        el.addEventListener('click', () => {
            const d = document.createElement('div');
            d.style.position = 'fixed';
            d.style.inset = 0;
            d.style.display = 'flex';
            d.style.alignItems = 'center';
            d.style.justifyContent = 'center';
            d.style.background = 'rgba(0,0,0,0.6)';
            d.innerHTML = `
                <div style='background:#071023;color:#e6eef6;padding:16px;border-radius:8px;min-width:280px;max-width:480px'>
                    <h4 style='margin:0 0 8px 0'>Sale details</h4>
                    <div style='max-height:300px;overflow:auto'>
                        ${s.items.map(it => `<div style="display:flex;justify-content:space-between;padding:6px 0">
                            <div>${it.name} x ${it.qty}</div>
                            <div>₱${(it.price*it.qty).toFixed(2)}</div>
                        </div>`).join('')}
                    </div>
                    <div style='display:flex;justify-content:flex-end;margin-top:12px'>
                        <button id="closeDetail">Close</button>
                    </div>
                </div>`;
            document.body.appendChild(d);
            document.getElementById('closeDetail').addEventListener('click', () => document.body.removeChild(d));
        });

        historyListEl.appendChild(el);
    });
}

// --- Checkout ---
function checkout(){
    const subtotal=Object.values(cart).reduce((s,l)=>s+l.item.price*l.qty,0);
    if(subtotal<=0){alert('Cart is empty'); return;}
    const cash=parseCurrencyInput(cashInput.value);
    if(cash<subtotal){alert('Please input sufficient Cash amount'); return;}
    const itemsArr=Object.values(cart).map(l=>({id:l.item.id,name:l.item.name,price:l.item.price,qty:l.qty}));
    const hist=loadHistory();

    const now = new Date();
    const timeNoSeconds = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
    hist.unshift({id:uid(),time:timeNoSeconds.toISOString(),items:itemsArr,subtotal});

    saveHistory(hist);
    cart={}; renderCart(); renderHistory();
    historyPanel.style.display='flex'; cartPanel.style.display='none';
    alert('Sale recorded');
    // notify adminpanel dashboards
localStorage.setItem('pos_last_update', Date.now().toString());

}

// --- Menu Buttons (History) ---
menuBtn.addEventListener('click', () => {
    historyPanel.style.display = 'flex';
    cartPanel.style.display = 'none';
    exportButtons.style.display = 'flex';  // show export buttons
});

menuBtnMobile.addEventListener('click', () => {
    historyPanel.style.display = 'flex';
    cartPanel.style.display = 'none';
    burgerDropdown.style.display='none';
    exportButtons.style.display = 'flex';  // show export buttons
});

// Hide export buttons when going back to cart
document.getElementById('goToCart').addEventListener('click', ()=>{
    cartPanel.style.display='flex';
    historyPanel.style.display='none';
    exportButtons.style.display='none';
});
document.getElementById('goToCartMobile').addEventListener('click', ()=>{
    cartPanel.style.display='flex';
    historyPanel.style.display='none';
    burgerDropdown.style.display='none';
    exportButtons.style.display='none';
});


// --- Search & Filters ---
searchInput.addEventListener('input',renderInventory);
categoryFilter.addEventListener('change',renderInventory);

// --- Go To Cart ---
document.getElementById('goToCart').addEventListener('click', ()=>{
    cartPanel.style.display='flex';
    historyPanel.style.display='none';
});
document.getElementById('goToCartMobile').addEventListener('click', ()=>{
    cartPanel.style.display='flex';
    historyPanel.style.display='none';
    burgerDropdown.style.display='none';
});

// --- Checkout & Clear ---
document.getElementById('checkoutBtn').addEventListener('click',checkout);
document.getElementById('clearCart').addEventListener('click',clearCart);
cashInput.addEventListener('input',updateSales);

// --- Mobile Burger Menu ---
burgerBtn.addEventListener('click', () => {
    burgerDropdown.style.display = burgerDropdown.style.display === 'flex' ? 'none' : 'flex';
});
document.addEventListener('click', (e) => {
    if (!burgerDropdown.contains(e.target) && e.target !== burgerBtn) {
        burgerDropdown.style.display = 'none';
    }
});
document.getElementById('openAddMobile').addEventListener('click', () => { 
    addItemModal.style.display='flex'; 
    burgerDropdown.style.display='none';
});
document.getElementById('openRemoveMobile').addEventListener('click', () => { 
    renderRemoveList(); 
    removeItemModal.style.display='flex'; 
    burgerDropdown.style.display='none';
});
cartBtnMobile.addEventListener('click', () => { 
    cartPanel.style.display = 'flex'; 
    historyPanel.style.display = 'none';
    burgerDropdown.style.display='none';
});

// --- Add / Remove Item Modals ---
openAdd.addEventListener('click',()=>{addItemModal.style.display='flex';});
document.getElementById('cancelNewItem').addEventListener('click',()=>{addItemModal.style.display='none';});
document.getElementById('saveNewItem').addEventListener('click',()=>{
    const name=newItemName.value.trim();
    const price=parseFloat(newItemPrice.value);
    const category=newItemCategory.value;
    const file=newItemImage.files[0];
    if(!name||isNaN(price)){alert('Enter valid name and price'); return;}
    if(file){
        const reader=new FileReader();
        reader.onload=function(e){
            inventory.push({id:uid(),name,price,category,image:e.target.result});
            saveInv(); renderInventory(); addItemModal.style.display='none';
            newItemName.value=''; newItemPrice.value=''; newItemCategory.value='Drinks'; newItemImage.value='';
        };
        reader.readAsDataURL(file);
    }else{
        inventory.push({id:uid(),name,price,category,image:''});
        saveInv(); renderInventory(); addItemModal.style.display='none';
        newItemName.value=''; newItemPrice.value=''; newItemCategory.value='Drinks';
    }
});

openRemove.addEventListener('click', () => { renderRemoveList(); removeItemModal.style.display='flex'; });
cancelRemoveItem.addEventListener('click', () => { removeItemModal.style.display='none'; });
function renderRemoveList() {
    removeItemList.innerHTML='';
    if(!inventory.length){removeItemList.innerHTML='<div style="opacity:0.7;text-align:center;">No items to remove</div>'; return;}
    inventory.forEach(it=>{
        const div=document.createElement('div');
        div.style.display='flex'; div.style.justifyContent='space-between'; div.style.alignItems='center'; div.style.padding='6px 0';
        div.innerHTML=`<div>${it.name} - ₱${it.price.toFixed(2)}</div><button style="background:#f87171;color:#fff;border:none;padding:4px 8px;border-radius:6px" onclick="removeItem('${it.id}')">Remove</button>`;
        removeItemList.appendChild(div);
    });
}
function removeItem(id){inventory=inventory.filter(x=>x.id!==id); saveInv(); renderInventory(); renderRemoveList();}
// --- Export Sales History to Excel ---
document.getElementById('exportExcelBtn').addEventListener('click', ()=>{
    const hist = loadHistory();
    if(!hist.length){ alert('No sales history to export'); return; }

    const rows = hist.map(s => ({
        Date: new Date(s.time).toLocaleString(),
        Items: s.items.map(it => `${it.name} x${it.qty} = ₱${(it.price*it.qty).toFixed(2)}`).join(", "),
        Subtotal: s.subtotal
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows, { header: ["Date","Items","Subtotal"] });

    // Bold headers
    const range = XLSX.utils.decode_range(ws['!ref']);
    for(let C = range.s.c; C <= range.e.c; ++C){
        const cell = ws[XLSX.utils.encode_cell({r:0,c:C})];
        if(cell) cell.s = { font: { bold: true } };
    }

    ws['!cols'] = [{wch:25},{wch:50},{wch:15}];
    XLSX.utils.book_append_sheet(wb, ws, "SalesHistory");
    XLSX.writeFile(wb, "Sales_History.xlsx");
});

// --- Enhanced Export Sales History to Excel ---
document.getElementById('exportExcelBtn').addEventListener('click', ()=>{
    const hist = loadHistory();
    if(!hist.length){ alert('No sales history to export'); return; }

    const rows = hist.map(s => ({
        Date: new Date(s.time).toLocaleString(),
        Items: s.items.map(it => `${it.name} x${it.qty} = ₱${(it.price*it.qty).toFixed(2)}`).join(", "),
        Subtotal: s.subtotal
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows, { header: ["Date","Items","Subtotal"] });

    // Advanced formatting
    const range = XLSX.utils.decode_range(ws['!ref']);
    for(let C = range.s.c; C <= range.e.c; ++C){
        const cell = ws[XLSX.utils.encode_cell({r:0,c:C})];
        if(cell){
            cell.s = { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "2A9D8F" } }, alignment: { horizontal: "center" } };
        }
    }
    ws['!cols'] = [{wch:25},{wch:60},{wch:15}];
    for(let R = 0; R <= range.e.r; ++R){
        for(let C = 0; C <= range.e.c; ++C){
            const cellRef = XLSX.utils.encode_cell({r:R,c:C});
            if(!ws[cellRef]) ws[cellRef] = { t:'s', v:'' };
            ws[cellRef].s = ws[cellRef].s || {};
            ws[cellRef].s.border = { top:{style:"thin",color:{rgb:"000000"}}, bottom:{style:"thin",color:{rgb:"000000"}}, left:{style:"thin",color:{rgb:"000000"}}, right:{style:"thin",color:{rgb:"000000"}} };
            if(R % 2 === 1) ws[cellRef].s.fill = { fgColor:{ rgb:"E0F7FA" } };
        }
    }
    for(let R=1; R<=range.e.r; R++){
        const cellRef = XLSX.utils.encode_cell({r:R,c:2});
        if(ws[cellRef]) ws[cellRef].z = '₱#,##0.00';
    }
    XLSX.utils.book_append_sheet(wb, ws, "SalesHistory");
    XLSX.writeFile(wb, "Sales_History_Advanced.xlsx");
});

// --- Export Sales History to PDF ---
document.getElementById('exportPdfBtn').addEventListener('click', ()=>{
    const hist = loadHistory();
    if(!hist.length){ alert('No sales history to export'); return; }

    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Sales History", 14, 22);

    const tableData = hist.map(s => [
        new Date(s.time).toLocaleString(),
        s.items.map(it => `${it.name} x${it.qty} = ₱${(it.price*it.qty).toFixed(2)}`).join(", "),
        `₱${s.subtotal.toFixed(2)}`
    ]);

    doc.autoTable({
        head: [['Date', 'Items', 'Subtotal']],
        body: tableData,
        startY: 30,
        styles: { fontSize: 10 },
        headStyles: { fillColor: [42, 157, 143], textColor: 255, halign: 'center' },
        alternateRowStyles: { fillColor: [224, 247, 250] },
        columnStyles: { 2: { halign: 'right' } }
    });

    doc.save('Sales_History.pdf');
});


// Logout button
logoutBtn.addEventListener('click', () => {
    if(currentUser.username){
        localStorage.removeItem('pos_user'); // remove session
        window.location.href = 'index.html'; // redirect to login
    }
});

// --- Init ---
loadInv(); renderInventory(); renderHistory(); updateSales();
cartPanel.style.display = 'flex';      // Show cart by default
historyPanel.style.display = 'none';    // Hide Sales History by default

// --- End of File ---