function CopyLink(element) {
    link = window.location.href.split("#")[0];
    link = link.replace(/\\?[^#]*/, '');
    reference = element.getAttribute('href');
    text = link + reference;
    navigator.clipboard.writeText(text);

    var x = document.getElementById("toast");
    x.className = "show";
    setTimeout(
        function(){
            x.className = x.className.replace("show", "");
        },
        3000
    );
}
